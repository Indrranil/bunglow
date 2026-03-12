// backend/src/routes/index.js
// All routes consolidated — split into separate files in production
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { getDb, helpers } = require('../db');
const { authMiddleware, ownerOnly } = require('../middleware/auth');
const { upload, processUpload } = require('../middleware/upload');
const emailService = require('../services/emailService');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret';
const JWT_EXPIRES = '30d';

// ─── AUTH ─────────────────────────────────────────────────────────
router.post('/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
  
  const db = getDb();
  const user = db.prepare(`SELECT * FROM users WHERE email = ? AND is_active = 1`).get(email);
  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: JWT_EXPIRES });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

router.put('/auth/change-password', authMiddleware, (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const db = getDb();
  const user = db.prepare(`SELECT * FROM users WHERE id = ?`).get(req.user.id);
  if (!bcrypt.compareSync(currentPassword, user.password)) {
    return res.status(401).json({ error: 'Current password incorrect' });
  }
  db.prepare(`UPDATE users SET password = ? WHERE id = ?`)
    .run(bcrypt.hashSync(newPassword, 10), req.user.id);
  res.json({ success: true });
});

// ─── DASHBOARD ────────────────────────────────────────────────────
router.get('/dashboard/owner', authMiddleware, ownerOnly, (req, res) => {
  const db = getDb();
  const now = new Date();
  const monthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2,'0')}`;

  const expensesByCategory = db.prepare(`
    SELECT category, SUM(amount) AS total FROM expenses
    WHERE strftime('%Y-%m', expense_date) = ? GROUP BY category
  `).all(monthStr);

  const expMap = {};
  expensesByCategory.forEach(e => { expMap[e.category] = e.total; });

  const yearlyData = db.prepare(`
    SELECT strftime('%Y-%m', expense_date) AS month, category, SUM(amount) AS total
    FROM expenses
    WHERE expense_date >= date('now', '-12 months')
    GROUP BY month, category
    ORDER BY month
  `).all();

  const caretaker = db.prepare(`SELECT * FROM users WHERE role='caretaker' LIMIT 1`).get();
  const stats = caretaker ? db.prepare(`SELECT * FROM caretaker_stats WHERE caretaker_id = ?`).get(caretaker.id) : null;
  
  const taskSummary = caretaker ? db.prepare(`
    SELECT 
      SUM(CASE WHEN status='done' THEN 1 ELSE 0 END) AS done,
      SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) AS pending,
      SUM(CASE WHEN status='leave' THEN 1 ELSE 0 END) AS leave,
      COUNT(*) AS total
    FROM task_log WHERE caretaker_id = ? AND log_date = date('now')
  `).get(caretaker.id) : {};

  const inventoryAlerts = db.prepare(`
    SELECT * FROM inventory_items
    WHERE next_service_date IS NOT NULL AND is_active = 1
    AND date(next_service_date) <= date('now', '+14 days')
    ORDER BY next_service_date LIMIT 5
  `).all();

  const pendingRequests = db.prepare(`SELECT COUNT(*) AS count FROM shopping_requests WHERE status = 'pending'`).get();
  const recentDiscards = db.prepare(`SELECT * FROM discarded_items ORDER BY created_at DESC LIMIT 3`).all();

  res.json({
    expenses: expMap,
    totalThisMonth: expensesByCategory.reduce((s, e) => s + e.total, 0),
    yearlyData,
    taskSummary,
    inventoryAlerts,
    gasStatus: helpers.getGasStatus(),
    pendingShoppingRequests: pendingRequests.count,
    recentDiscards,
    caretakerStats: stats,
  });
});

// ─── TASKS ────────────────────────────────────────────────────────
router.get('/tasks/today', authMiddleware, (req, res) => {
  const db = getDb();
  const today = new Date().toISOString().split('T')[0];
  
  const leaveToday = db.prepare(`SELECT id FROM leaves WHERE leave_date = ?`).get(today);
  const tasks = db.prepare(`
    SELECT tl.*, 
      GROUP_CONCAT(tp.photo_url) AS proof_urls,
      GROUP_CONCAT(tp.flagged) AS proof_flags
    FROM task_log tl
    LEFT JOIN task_proofs tp ON tp.task_log_id = tl.id
    WHERE tl.log_date = ? AND tl.caretaker_id = ?
    GROUP BY tl.id
    ORDER BY tl.status DESC, tl.task_name_en
  `).all(today, req.user.id);

  res.json({ tasks, isLeaveDay: !!leaveToday, date: today });
});

router.get('/tasks/calendar', authMiddleware, (req, res) => {
  const { year, month } = req.query;
  const db = getDb();
  const monthStr = `${year}-${String(month).padStart(2,'0')}`;
  
  const tasks = db.prepare(`
    SELECT tl.*, 
      GROUP_CONCAT(tp.photo_url) AS proof_urls
    FROM task_log tl
    LEFT JOIN task_proofs tp ON tp.task_log_id = tl.id
    WHERE strftime('%Y-%m', tl.log_date) = ?
    GROUP BY tl.id
    ORDER BY tl.log_date, tl.task_name_en
  `).all(monthStr);

  // Group by date
  const byDate = {};
  tasks.forEach(t => {
    if (!byDate[t.log_date]) byDate[t.log_date] = [];
    byDate[t.log_date].push(t);
  });

  res.json({ tasks: byDate, month: monthStr });
});

router.put('/tasks/:logId/complete', authMiddleware, upload.array('photos', 5), processUpload, (req, res) => {
  const db = getDb();
  const { logId } = req.params;
  const { notes } = req.body;

  const task = db.prepare(`SELECT * FROM task_log WHERE id = ? AND caretaker_id = ?`).get(logId, req.user.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });

  // Check if requires proof photo
  const template = task.template_id ? 
    db.prepare(`SELECT requires_photo FROM task_templates WHERE id = ?`).get(task.template_id) : null;
  
  if (template?.requires_photo && (!req.files || req.files.length === 0)) {
    return res.status(400).json({ error: 'This task requires at least one photo proof' });
  }

  const tx = db.transaction(() => {
    db.prepare(`
      UPDATE task_log SET status='done', completed_at=datetime('now'), notes=?
      WHERE id = ?
    `).run(notes || null, logId);

    if (req.files?.length) {
      const insertProof = db.prepare(`
        INSERT INTO task_proofs (id, task_log_id, photo_url, photo_hash, flagged, flag_reason)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      req.files.forEach(file => {
        const isDuplicate = helpers.isPhotoDuplicate(file.hash);
        insertProof.run(
          uuidv4(), logId, file.url, file.hash,
          isDuplicate ? 1 : 0,
          isDuplicate ? 'Similar photo uploaded recently — please verify' : null
        );
      });
    }
  });
  tx();
  res.json({ success: true });
});

router.get('/tasks/owner/all', authMiddleware, ownerOnly, (req, res) => {
  const { date, month, status } = req.query;
  const db = getDb();
  
  let where = '1=1';
  const params = [];
  if (date) { where += ' AND tl.log_date = ?'; params.push(date); }
  else if (month) { where += ` AND strftime('%Y-%m', tl.log_date) = ?`; params.push(month); }
  if (status) { where += ' AND tl.status = ?'; params.push(status); }

  const tasks = db.prepare(`
    SELECT tl.*, u.name AS caretaker_name,
      GROUP_CONCAT(tp.photo_url) AS proof_urls,
      SUM(tp.flagged) AS flagged_count
    FROM task_log tl
    LEFT JOIN users u ON tl.caretaker_id = u.id
    LEFT JOIN task_proofs tp ON tp.task_log_id = tl.id
    WHERE ${where}
    GROUP BY tl.id
    ORDER BY tl.log_date DESC, tl.task_name_en
  `).all(...params);

  res.json({ tasks });
});

// ─── TASK TEMPLATES & SCHEDULE (Owner manages) ───────────────────
router.get('/task-templates', authMiddleware, (req, res) => {
  const db = getDb();
  res.json({ templates: db.prepare(`SELECT * FROM task_templates ORDER BY category, name_en`).all() });
});

router.post('/task-templates', authMiddleware, ownerOnly, (req, res) => {
  const { name_en, name_mr, category, icon, requires_photo } = req.body;
  if (!name_en || !name_mr) return res.status(400).json({ error: 'Both English and Marathi names required' });
  const db = getDb();
  const id = uuidv4();
  db.prepare(`
    INSERT INTO task_templates (id, name_en, name_mr, category, icon, requires_photo, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, name_en, name_mr, category || 'cleaning', icon || '✅', requires_photo ? 1 : 0, req.user.id);
  res.json({ success: true, id });
});

router.put('/task-templates/:id', authMiddleware, ownerOnly, (req, res) => {
  const { name_en, name_mr, category, icon, requires_photo, is_active } = req.body;
  const db = getDb();
  db.prepare(`
    UPDATE task_templates SET name_en=?, name_mr=?, category=?, icon=?, requires_photo=?, is_active=?
    WHERE id=?
  `).run(name_en, name_mr, category, icon, requires_photo ? 1 : 0, is_active ? 1 : 0, req.params.id);
  res.json({ success: true });
});

router.delete('/task-templates/:id', authMiddleware, ownerOnly, (req, res) => {
  const db = getDb();
  db.prepare(`UPDATE task_templates SET is_active=0 WHERE id=?`).run(req.params.id);
  res.json({ success: true });
});

router.get('/task-schedule', authMiddleware, (req, res) => {
  const db = getDb();
  const schedules = db.prepare(`
    SELECT ts.*, tt.name_en, tt.name_mr, tt.icon, tt.category
    FROM task_schedule ts
    LEFT JOIN task_templates tt ON ts.template_id = tt.id
    ORDER BY ts.recurrence, ts.scheduled_date
  `).all();
  res.json({ schedules });
});

router.post('/task-schedule', authMiddleware, ownerOnly, (req, res) => {
  const { template_id, custom_name_en, custom_name_mr, scheduled_date, recurrence, recurrence_days, notes_en, notes_mr } = req.body;
  const db = getDb();
  const id = uuidv4();
  db.prepare(`
    INSERT INTO task_schedule 
      (id, template_id, custom_name_en, custom_name_mr, scheduled_date, recurrence, recurrence_days, notes_en, notes_mr, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, template_id || null, custom_name_en || null, custom_name_mr || null,
    scheduled_date, recurrence || 'daily', JSON.stringify(recurrence_days || []),
    notes_en || null, notes_mr || null, req.user.id);
  res.json({ success: true, id });
});

router.delete('/task-schedule/:id', authMiddleware, ownerOnly, (req, res) => {
  getDb().prepare(`DELETE FROM task_schedule WHERE id=?`).run(req.params.id);
  res.json({ success: true });
});

// ─── LEAVES ───────────────────────────────────────────────────────
router.post('/leaves', authMiddleware, ownerOnly, (req, res) => {
  const { leave_date, reason } = req.body;
  const db = getDb();
  const caretaker = db.prepare(`SELECT id FROM users WHERE role='caretaker' LIMIT 1`).get();
  if (!caretaker) return res.status(404).json({ error: 'No caretaker found' });

  db.prepare(`
    INSERT OR IGNORE INTO leaves (id, caretaker_id, leave_date, marked_by, reason)
    VALUES (?, ?, ?, ?, ?)
  `).run(uuidv4(), caretaker.id, leave_date, req.user.id, reason || null);

  // Mark all today's tasks as leave
  db.prepare(`UPDATE task_log SET status='leave', leave_day=1 WHERE caretaker_id=? AND log_date=?`)
    .run(caretaker.id, leave_date);

  res.json({ success: true });
});

router.delete('/leaves/:date', authMiddleware, ownerOnly, (req, res) => {
  const db = getDb();
  const caretaker = db.prepare(`SELECT id FROM users WHERE role='caretaker' LIMIT 1`).get();
  db.prepare(`DELETE FROM leaves WHERE leave_date=? AND caretaker_id=?`).run(req.params.date, caretaker.id);
  // Restore tasks to pending
  db.prepare(`UPDATE task_log SET status='pending', leave_day=0 WHERE caretaker_id=? AND log_date=?`)
    .run(caretaker.id, req.params.date);
  res.json({ success: true });
});

router.get('/leaves', authMiddleware, (req, res) => {
  const { month } = req.query;
  const db = getDb();
  let q = `SELECT * FROM leaves`;
  const params = [];
  if (month) { q += ` WHERE strftime('%Y-%m', leave_date) = ?`; params.push(month); }
  res.json({ leaves: db.prepare(q + ' ORDER BY leave_date DESC').all(...params) });
});

// ─── METER READINGS ───────────────────────────────────────────────
router.post('/meter-readings', authMiddleware, upload.single('photo'), processUpload, (req, res) => {
  const { reading_value, reading_date, notes } = req.body;
  if (!reading_value) return res.status(400).json({ error: 'Reading value required' });

  const db = getDb();
  const date = reading_date || new Date().toISOString().split('T')[0];
  const rate = parseFloat(helpers.getConfig('electricity_rate_per_unit') || 9);

  // Get previous reading
  const prev = db.prepare(`
    SELECT reading_value FROM meter_readings
    WHERE reading_date < ? ORDER BY reading_date DESC LIMIT 1
  `).get(date);

  const units = prev ? parseFloat(reading_value) - prev.reading_value : 0;
  const cost = units > 0 ? units * rate : 0;

  db.prepare(`
    INSERT OR REPLACE INTO meter_readings
      (id, reading_date, reading_value, photo_url, photo_hash, caretaker_id, units_consumed, estimated_cost, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    uuidv4(), date, parseFloat(reading_value),
    req.file?.url || null, req.file?.hash || null,
    req.user.id, units > 0 ? units : null, cost > 0 ? cost : null, notes || null
  );

  res.json({ success: true, units, estimatedCost: cost });
});

router.get('/meter-readings', authMiddleware, (req, res) => {
  const { month } = req.query;
  const db = getDb();
  let q = `SELECT * FROM meter_readings`;
  const params = [];
  if (month) { q += ` WHERE strftime('%Y-%m', reading_date) = ?`; params.push(month); }
  res.json({ readings: db.prepare(q + ' ORDER BY reading_date DESC').all(...params) });
});

// ─── EXPENSES ─────────────────────────────────────────────────────
router.get('/expenses', authMiddleware, (req, res) => {
  const { month, category } = req.query;
  const db = getDb();
  let where = '1=1';
  const params = [];
  if (month) { where += ` AND strftime('%Y-%m', expense_date) = ?`; params.push(month); }
  if (category) { where += ' AND category = ?'; params.push(category); }
  const expenses = db.prepare(`
    SELECT e.*, u.name AS logged_by_name FROM expenses e
    LEFT JOIN users u ON e.logged_by = u.id
    WHERE ${where} ORDER BY expense_date DESC
  `).all(...params);
  res.json({ expenses });
});

router.post('/expenses', authMiddleware, upload.single('bill'), processUpload, (req, res) => {
  const { category, amount, description, expense_date, item_id, notes } = req.body;
  if (!category || !amount || !expense_date) return res.status(400).json({ error: 'Category, amount, and date required' });

  const db = getDb();
  db.prepare(`
    INSERT INTO expenses (id, category, amount, description, expense_date, bill_url, bill_hash, item_id, logged_by, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(uuidv4(), category, parseFloat(amount), description || null,
    expense_date, req.file?.url || null, req.file?.hash || null,
    item_id || null, req.user.id, notes || null);
  
  res.json({ success: true });
});

router.delete('/expenses/:id', authMiddleware, ownerOnly, (req, res) => {
  getDb().prepare(`DELETE FROM expenses WHERE id=?`).run(req.params.id);
  res.json({ success: true });
});

// ─── RECURRING BILLS ──────────────────────────────────────────────
router.get('/bills', authMiddleware, (req, res) => {
  res.json({ bills: getDb().prepare(`SELECT * FROM recurring_bills ORDER BY frequency, due_day`).all() });
});

router.post('/bills', authMiddleware, ownerOnly, (req, res) => {
  const { name, category, amount, due_day, due_month, frequency, remind_days_before, notes } = req.body;
  const db = getDb();
  const id = uuidv4();
  db.prepare(`
    INSERT INTO recurring_bills (id, name, category, amount, due_day, due_month, frequency, remind_days_before, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, name, category, amount || null, due_day || 1, due_month || null,
    frequency || 'monthly', remind_days_before || 5, notes || null);
  res.json({ success: true, id });
});

router.put('/bills/:id', authMiddleware, ownerOnly, (req, res) => {
  const { amount, due_day, remind_days_before, is_active, notes } = req.body;
  getDb().prepare(`
    UPDATE recurring_bills SET amount=?, due_day=?, remind_days_before=?, is_active=?, notes=? WHERE id=?
  `).run(amount, due_day, remind_days_before, is_active ? 1 : 0, notes, req.params.id);
  res.json({ success: true });
});

router.post('/bills/:id/pay', authMiddleware, upload.single('bill'), processUpload, (req, res) => {
  const { paid_date, amount, notes } = req.body;
  const db = getDb();
  db.prepare(`
    INSERT INTO bill_payments (id, bill_id, paid_date, amount, bill_url, notes, logged_by)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(uuidv4(), req.params.id, paid_date, amount, req.file?.url || null, notes || null, req.user.id);
  db.prepare(`UPDATE recurring_bills SET last_paid_date=?, last_paid_amount=? WHERE id=?`)
    .run(paid_date, amount, req.params.id);
  // Also add as expense
  const bill = db.prepare(`SELECT * FROM recurring_bills WHERE id=?`).get(req.params.id);
  if (bill) {
    db.prepare(`INSERT INTO expenses (id,category,amount,description,expense_date,logged_by) VALUES (?,?,?,?,?,?)`)
      .run(uuidv4(), bill.category, amount, `${bill.name} payment`, paid_date, req.user.id);
  }
  res.json({ success: true });
});

// ─── INVENTORY ────────────────────────────────────────────────────
router.get('/inventory', authMiddleware, (req, res) => {
  const { category } = req.query;
  const db = getDb();
  let q = `SELECT * FROM inventory_items WHERE is_active = 1`;
  const params = [];
  if (category) { q += ' AND category = ?'; params.push(category); }
  res.json({ items: db.prepare(q + ' ORDER BY category, name').all(...params) });
});

router.post('/inventory', authMiddleware, upload.single('photo'), processUpload, (req, res) => {
  const { name, category, description, purchase_date, purchase_cost, location, 
          serial_number, brand, warranty_expiry, service_interval_days, next_service_date, notes } = req.body;
  if (!name) return res.status(400).json({ error: 'Item name required' });
  const db = getDb();
  const id = uuidv4();
  db.prepare(`
    INSERT INTO inventory_items 
      (id, name, category, description, photo_url, purchase_date, purchase_cost,
       location, serial_number, brand, warranty_expiry, service_interval_days, next_service_date, notes, added_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, name, category || 'general', description || null, req.file?.url || null,
    purchase_date || null, purchase_cost ? parseFloat(purchase_cost) : null,
    location || null, serial_number || null, brand || null, warranty_expiry || null,
    service_interval_days ? parseInt(service_interval_days) : null,
    next_service_date || null, notes || null, req.user.id);
  res.json({ success: true, id });
});

router.put('/inventory/:id', authMiddleware, upload.single('photo'), processUpload, (req, res) => {
  const fields = ['name','category','description','location','condition','serial_number',
                  'brand','warranty_expiry','service_interval_days','next_service_date','notes','purchase_cost'];
  const db = getDb();
  const updates = fields.map(f => `${f} = @${f}`).join(', ');
  const data = { id: req.params.id, updated_at: new Date().toISOString() };
  fields.forEach(f => { data[f] = req.body[f] !== undefined ? req.body[f] : undefined; });
  if (req.file) data.photo_url = req.file.url;
  
  const current = db.prepare(`SELECT * FROM inventory_items WHERE id=?`).get(req.params.id);
  if (!current) return res.status(404).json({ error: 'Item not found' });
  
  const merged = { ...current, ...Object.fromEntries(Object.entries(data).filter(([,v]) => v !== undefined)) };
  db.prepare(`
    UPDATE inventory_items SET name=@name, category=@category, description=@description,
    location=@location, condition=@condition, serial_number=@serial_number, brand=@brand,
    warranty_expiry=@warranty_expiry, service_interval_days=@service_interval_days,
    next_service_date=@next_service_date, notes=@notes, purchase_cost=@purchase_cost,
    updated_at=datetime('now')
    WHERE id=@id
  `).run({ ...merged, id: req.params.id });
  res.json({ success: true });
});

router.post('/inventory/:id/service', authMiddleware, upload.single('invoice'), processUpload, (req, res) => {
  const { service_date, service_type, description, cost, technician, next_due_date } = req.body;
  const db = getDb();
  const id = uuidv4();
  
  db.prepare(`
    INSERT INTO item_service_log (id, item_id, service_date, service_type, description, cost, technician, invoice_url, next_due_date, logged_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, req.params.id, service_date, service_type || 'routine', description || null,
    cost ? parseFloat(cost) : null, technician || null, req.file?.url || null,
    next_due_date || null, req.user.id);

  // Update item's next service date
  if (next_due_date) {
    db.prepare(`UPDATE inventory_items SET next_service_date=?, updated_at=datetime('now') WHERE id=?`)
      .run(next_due_date, req.params.id);
  }
  
  // Log as expense
  if (cost) {
    const item = db.prepare(`SELECT name FROM inventory_items WHERE id=?`).get(req.params.id);
    db.prepare(`INSERT INTO expenses (id,category,amount,description,expense_date,item_id,logged_by) VALUES (?,?,?,?,?,?,?)`)
      .run(uuidv4(), 'repair', parseFloat(cost), `Service: ${item?.name}`, service_date, req.params.id, req.user.id);
  }
  res.json({ success: true, id });
});

router.get('/inventory/:id/history', authMiddleware, (req, res) => {
  const db = getDb();
  const item = db.prepare(`SELECT * FROM inventory_items WHERE id=?`).get(req.params.id);
  const services = db.prepare(`SELECT * FROM item_service_log WHERE item_id=? ORDER BY service_date DESC`).all(req.params.id);
  const expenses = db.prepare(`SELECT * FROM expenses WHERE item_id=? ORDER BY expense_date DESC`).all(req.params.id);
  res.json({ item, services, expenses });
});

// ─── GAS CYLINDERS ────────────────────────────────────────────────
router.get('/gas', authMiddleware, (req, res) => {
  res.json({ cylinders: helpers.getGasStatus() });
});

router.post('/gas/refill', authMiddleware, upload.single('bill'), processUpload, (req, res) => {
  const { cylinder_no, refill_date, empty_date, cost, notes } = req.body;
  const cylinderNo = parseInt(cylinder_no);
  
  const canRefill = helpers.canRefillCylinder(cylinderNo);
  if (!canRefill.canRefill) {
    return res.status(400).json({ error: canRefill.reason, canRefillOn: canRefill.canRefillOn });
  }

  const db = getDb();
  // Update existing or insert new record
  const existing = db.prepare(`
    SELECT id FROM gas_cylinders WHERE cylinder_no=? AND refill_date IS NULL ORDER BY created_at DESC LIMIT 1
  `).get(cylinderNo);

  if (existing) {
    db.prepare(`UPDATE gas_cylinders SET refill_date=?, refill_cost=?, bill_url=?, empty_date=COALESCE(?, empty_date), notes=? WHERE id=?`)
      .run(refill_date, cost ? parseFloat(cost) : null, req.file?.url || null, empty_date || null, notes || null, existing.id);
  } else {
    db.prepare(`INSERT INTO gas_cylinders (id, cylinder_no, empty_date, refill_date, refill_cost, bill_url, notes, logged_by) VALUES (?,?,?,?,?,?,?,?)`)
      .run(uuidv4(), cylinderNo, empty_date || null, refill_date, cost ? parseFloat(cost) : null, req.file?.url || null, notes || null, req.user.id);
  }

  // Prepare next cylinder record
  db.prepare(`INSERT OR IGNORE INTO gas_cylinders (id, cylinder_no, notes) VALUES (?,?,?)`)
    .run(uuidv4(), cylinderNo, `New cycle started ${refill_date}`);

  if (cost) {
    db.prepare(`INSERT INTO expenses (id,category,amount,description,expense_date,logged_by) VALUES (?,?,?,?,?,?)`)
      .run(uuidv4(), 'gas_cylinder', parseFloat(cost), `Gas Cylinder ${cylinderNo} refill`, refill_date, req.user.id);
  }
  res.json({ success: true });
});

router.post('/gas/empty', authMiddleware, (req, res) => {
  const { cylinder_no, empty_date, notes } = req.body;
  const db = getDb();
  db.prepare(`INSERT INTO gas_cylinders (id, cylinder_no, empty_date, notes, logged_by) VALUES (?,?,?,?,?)`)
    .run(uuidv4(), parseInt(cylinder_no), empty_date, notes || null, req.user.id);
  res.json({ success: true });
});

// ─── DAILY REGISTER ───────────────────────────────────────────────
router.get('/register', authMiddleware, (req, res) => {
  const { month } = req.query;
  const db = getDb();
  let q = `SELECT dr.*, u.name AS logged_by_name FROM daily_register dr LEFT JOIN users u ON dr.logged_by=u.id`;
  const params = [];
  if (month) { q += ` WHERE strftime('%Y-%m', entry_date) = ?`; params.push(month); }
  res.json({ entries: db.prepare(q + ' ORDER BY entry_date DESC').all(...params) });
});

router.post('/register', authMiddleware, upload.single('photo'), processUpload, (req, res) => {
  const { item_name, category, quantity, unit, cost, description, entry_date } = req.body;
  if (!item_name) return res.status(400).json({ error: 'Item name required' });
  const db = getDb();
  db.prepare(`
    INSERT INTO daily_register (id, entry_date, item_name, category, quantity, unit, cost, description, photo_url, logged_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(uuidv4(), entry_date || new Date().toISOString().split('T')[0],
    item_name, category || 'consumable', quantity ? parseFloat(quantity) : null,
    unit || null, cost ? parseFloat(cost) : null, description || null,
    req.file?.url || null, req.user.id);
  res.json({ success: true });
});

// ─── SHOPPING REQUESTS ────────────────────────────────────────────
router.get('/shopping', authMiddleware, (req, res) => {
  const db = getDb();
  const requests = db.prepare(`
    SELECT sr.*, u.name AS requested_by_name FROM shopping_requests sr
    LEFT JOIN users u ON sr.requested_by=u.id
    ORDER BY urgency DESC, created_at DESC
  `).all();
  res.json({ requests });
});

router.post('/shopping', authMiddleware, upload.single('photo'), processUpload, (req, res) => {
  const { item_name, description, quantity, urgency } = req.body;
  if (!item_name) return res.status(400).json({ error: 'Item name required' });
  const db = getDb();
  db.prepare(`
    INSERT INTO shopping_requests (id, item_name, description, quantity, urgency, photo_url, requested_by)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(uuidv4(), item_name, description || null, quantity || null,
    urgency || 'normal', req.file?.url || null, req.user.id);
  res.json({ success: true });
});

router.put('/shopping/:id/status', authMiddleware, ownerOnly, (req, res) => {
  const { status, notes_owner } = req.body;
  getDb().prepare(`UPDATE shopping_requests SET status=?, notes_owner=?, updated_at=datetime('now') WHERE id=?`)
    .run(status, notes_owner || null, req.params.id);
  res.json({ success: true });
});

// ─── DISCARDED ITEMS ─────────────────────────────────────────────
router.get('/discarded', authMiddleware, (req, res) => {
  const db = getDb();
  res.json({ items: db.prepare(`
    SELECT di.*, ii.name AS inventory_name, u.name AS logged_by_name FROM discarded_items di
    LEFT JOIN inventory_items ii ON di.item_id=ii.id
    LEFT JOIN users u ON di.logged_by=u.id
    ORDER BY created_at DESC
  `).all() });
});

router.post('/discarded', authMiddleware, upload.fields([
  { name: 'photo', maxCount: 1 },
  { name: 'voice_note', maxCount: 1 }
]), async (req, res) => {
  const files = req.files || {};
  const photoFile = files.photo?.[0];
  const voiceFile = files.voice_note?.[0];
  
  if (photoFile) {
    const { processUpload: pu } = require('../middleware/upload');
    // hash manually
    const { getFileHash } = require('../middleware/upload');
    photoFile.url = `/uploads/${require('path').relative(require('../middleware/upload').UPLOADS_DIR, photoFile.path).replace(/\\/g, '/')}`;
    photoFile.hash = await getFileHash(photoFile.path);
  }
  if (voiceFile) {
    voiceFile.url = `/uploads/${require('path').relative(require('../middleware/upload').UPLOADS_DIR, voiceFile.path).replace(/\\/g, '/')}`;
  }

  const { item_name, item_id, discard_date, reason, discard_type, replacement_needed } = req.body;
  if (!item_name) return res.status(400).json({ error: 'Item name required' });
  
  const db = getDb();
  db.prepare(`
    INSERT INTO discarded_items (id, item_name, item_id, discard_date, reason, voice_note_url, photo_url, discard_type, replacement_needed, logged_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(uuidv4(), item_name, item_id || null,
    discard_date || new Date().toISOString().split('T')[0],
    reason || null, voiceFile?.url || null, photoFile?.url || null,
    discard_type || 'worn_out', replacement_needed ? 1 : 0, req.user.id);

  // Mark inventory item as discarded
  if (item_id) {
    db.prepare(`UPDATE inventory_items SET condition='discarded', is_active=0 WHERE id=?`).run(item_id);
  }
  res.json({ success: true });
});

// ─── MAILING LIST ─────────────────────────────────────────────────
router.get('/mailing-list', authMiddleware, ownerOnly, (req, res) => {
  res.json({ list: getDb().prepare(`SELECT * FROM mailing_list ORDER BY name`).all() });
});

router.post('/mailing-list', authMiddleware, ownerOnly, (req, res) => {
  const { name, email } = req.body;
  if (!name || !email) return res.status(400).json({ error: 'Name and email required' });
  getDb().prepare(`INSERT OR IGNORE INTO mailing_list (id, name, email, added_by) VALUES (?,?,?,?)`)
    .run(uuidv4(), name, email, req.user.id);
  res.json({ success: true });
});

router.put('/mailing-list/:id', authMiddleware, ownerOnly, (req, res) => {
  const { is_active, name } = req.body;
  getDb().prepare(`UPDATE mailing_list SET is_active=?, name=COALESCE(?,name) WHERE id=?`)
    .run(is_active ? 1 : 0, name || null, req.params.id);
  res.json({ success: true });
});

router.delete('/mailing-list/:id', authMiddleware, ownerOnly, (req, res) => {
  getDb().prepare(`DELETE FROM mailing_list WHERE id=?`).run(req.params.id);
  res.json({ success: true });
});

// ─── CONFIG / SETTINGS ────────────────────────────────────────────
router.get('/config', authMiddleware, ownerOnly, (req, res) => {
  res.json({ config: helpers.getAllConfig() });
});

router.put('/config/:key', authMiddleware, ownerOnly, (req, res) => {
  const { value } = req.body;
  helpers.setConfig(req.params.key, value, req.user.id);
  res.json({ success: true });
});

// ─── NOTIFICATIONS ────────────────────────────────────────────────
router.get('/notifications', authMiddleware, (req, res) => {
  const db = getDb();
  const notes = db.prepare(`
    SELECT * FROM notifications
    WHERE recipient_id IS NULL OR recipient_id = ?
    ORDER BY created_at DESC LIMIT 50
  `).all(req.user.id);
  res.json({ notifications: notes });
});

router.put('/notifications/:id/read', authMiddleware, (req, res) => {
  getDb().prepare(`UPDATE notifications SET is_read=1 WHERE id=?`).run(req.params.id);
  res.json({ success: true });
});

router.put('/notifications/read-all', authMiddleware, (req, res) => {
  getDb().prepare(`UPDATE notifications SET is_read=1 WHERE recipient_id IS NULL OR recipient_id=?`).run(req.user.id);
  res.json({ success: true });
});

// ─── CARETAKER STATS / GAMIFICATION ──────────────────────────────
router.get('/caretaker/stats', authMiddleware, (req, res) => {
  const db = getDb();
  const caretaker = db.prepare(`SELECT * FROM users WHERE role='caretaker' LIMIT 1`).get();
  if (!caretaker) return res.json({ stats: null });
  const stats = db.prepare(`SELECT * FROM caretaker_stats WHERE caretaker_id=?`).get(caretaker.id);
  const rate30 = helpers.getCompletionRate(caretaker.id, 30);
  res.json({ stats: { ...stats, badges: JSON.parse(stats?.badges || '[]') }, rate30 });
});

module.exports = router;
