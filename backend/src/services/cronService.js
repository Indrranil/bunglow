// backend/src/services/cronService.js
// All scheduled jobs — times are configurable via DB config
const cron = require('node-cron');
const { getDb, helpers } = require('../db');
const emailService = require('./emailService');
const { v4: uuidv4 } = require('uuid');

function addNotification(type, title, body, recipientId = null, relatedId = null, relatedType = null) {
  const db = getDb();
  db.prepare(`
    INSERT INTO notifications (id, type, title, body, recipient_id, related_id, related_type)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(uuidv4(), type, title, body, recipientId, relatedId, relatedType);
}

// ─── JOB: GENERATE TODAY'S TASK LOGS ─────────────────────────────
// Runs at midnight — creates pending task_log rows for all scheduled tasks
function generateDailyTasks() {
  const db = getDb();
  const today = new Date().toISOString().split('T')[0];
  const dayName = ['SUN','MON','TUE','WED','THU','FRI','SAT'][new Date().getDay()];

  // Check if caretaker is on leave
  const leaveToday = db.prepare(`SELECT id FROM leaves WHERE leave_date = ?`).get(today);
  const isLeave = !!leaveToday;

  const schedules = db.prepare(`
    SELECT ts.*, tt.name_en, tt.name_mr
    FROM task_schedule ts
    LEFT JOIN task_templates tt ON ts.template_id = tt.id
    WHERE (
      ts.recurrence = 'daily'
      OR (ts.recurrence = 'weekly' AND instr(COALESCE(ts.recurrence_days,'[]'), ?) > 0)
      OR (ts.recurrence = 'once' AND ts.scheduled_date = ?)
      OR (ts.recurrence = 'monthly' AND strftime('%d', ts.scheduled_date) = strftime('%d', 'now'))
    )
  `).all(dayName, today);

  const caretaker = db.prepare(`SELECT id FROM users WHERE role='caretaker' AND is_active=1 LIMIT 1`).get();
  if (!caretaker) return;

  const insert = db.prepare(`
    INSERT OR IGNORE INTO task_log
      (id, schedule_id, template_id, task_name_en, task_name_mr, log_date, status, caretaker_id, leave_day)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const status = isLeave ? 'leave' : 'pending';
  const tx = db.transaction(() => {
    schedules.forEach(s => {
      insert.run(
        uuidv4(), s.id, s.template_id,
        s.custom_name_en || s.name_en,
        s.custom_name_mr || s.name_mr,
        today, status, caretaker.id, isLeave ? 1 : 0
      );
    });
  });
  tx();
  console.log(`[CRON] Generated ${schedules.length} tasks for ${today} (leave: ${isLeave})`);
}

// ─── JOB: METER READING REMINDER ─────────────────────────────────
async function checkMeterReading() {
  const db = getDb();
  const today = new Date().toISOString().split('T')[0];

  // Check if on leave
  const leaveToday = db.prepare(`SELECT id FROM leaves WHERE leave_date = ?`).get(today);
  if (leaveToday) { console.log('[CRON] Meter reading skipped — caretaker on leave'); return; }

  // Check if reading already uploaded
  const reading = db.prepare(`SELECT id FROM meter_readings WHERE reading_date = ?`).get(today);
  if (reading) { console.log('[CRON] Meter reading already uploaded'); return; }

  // Send reminder
  const caretaker = db.prepare(`SELECT * FROM users WHERE role='caretaker' AND is_active=1 LIMIT 1`).get();
  if (caretaker?.email) {
    await emailService.sendMeterReadingReminder(caretaker.email, caretaker.name);
  }

  // In-app notification
  if (caretaker) {
    addNotification('reminder', '⚡ मीटर रीडिंग', 'आजचे वीज मीटर रीडिंग अजून टाकले नाही.', caretaker.id);
  }
}

// ─── JOB: SERVICE ALERTS ─────────────────────────────────────────
async function checkServiceAlerts() {
  const db = getDb();
  const alertDays = parseInt(helpers.getConfig('pre_service_alert_days') || 3);

  const items = db.prepare(`
    SELECT * FROM inventory_items
    WHERE next_service_date IS NOT NULL
    AND is_active = 1
    AND condition != 'discarded'
    AND date(next_service_date) <= date('now', '+' || ? || ' days')
    AND date(next_service_date) >= date('now')
  `).all(alertDays);

  for (const item of items) {
    const dueDate = new Date(item.next_service_date);
    const daysUntil = Math.ceil((dueDate - new Date()) / 86400000);

    await emailService.sendServiceAlert(item, daysUntil);
    addNotification('alert', `🔧 Service Due: ${item.name}`, 
      `${item.name} is due for service in ${daysUntil} days`, null, item.id, 'inventory_items');
  }
}

// ─── JOB: BILL REMINDERS ─────────────────────────────────────────
async function checkBillReminders() {
  const db = getDb();
  const today = new Date();
  const bills = db.prepare(`SELECT * FROM recurring_bills WHERE is_active = 1`).all();

  for (const bill of bills) {
    let dueDate;
    if (bill.frequency === 'monthly') {
      dueDate = new Date(today.getFullYear(), today.getMonth(), bill.due_day);
    } else if (bill.frequency === 'annually') {
      dueDate = new Date(today.getFullYear(), (bill.due_month || 1) - 1, bill.due_day);
      // If already past this year, check next year
      if (dueDate < today) dueDate.setFullYear(dueDate.getFullYear() + 1);
    }
    if (!dueDate) continue;

    const daysUntil = Math.ceil((dueDate - today) / 86400000);
    if (daysUntil >= 0 && daysUntil <= bill.remind_days_before) {
      await emailService.sendBillReminder(bill, daysUntil);
      addNotification('reminder', `💳 ${bill.name} Due`, 
        `${bill.name} is due in ${daysUntil} days. Expected: ₹${bill.amount}`);
    }
  }
}

// ─── JOB: GAS CYLINDER ALERTS ────────────────────────────────────
async function checkGasAlerts() {
  const db = getDb();
  const avgDays = parseInt(helpers.getConfig('gas_cylinder_avg_duration_days') || 60);
  const warningDays = 7;

  const cylinders = helpers.getGasStatus();

  for (const c of cylinders) {
    if (!c.refill_date || !c.predictedEmpty) continue;
    const daysUntilEmpty = Math.ceil((new Date(c.predictedEmpty) - new Date()) / 86400000);
    
    if (daysUntilEmpty >= 0 && daysUntilEmpty <= warningDays) {
      await emailService.sendGasCylinderAlert(c.cylinder_no, 'Running Low', {
        'Cylinder': c.cylinder_no,
        'Last Refilled': c.refill_date,
        'Predicted Empty': c.predictedEmpty,
        'Days Remaining': `~${daysUntilEmpty} days`,
        'Can Refill Now': c.canRefill.canRefill ? 'Yes' : `No — ${c.canRefill.reason}`,
      });
    }
  }
}

// ─── JOB: WEEKLY CARETAKER REPORT ────────────────────────────────
async function sendWeeklyReport() {
  const db = getDb();
  const caretaker = db.prepare(`SELECT * FROM users WHERE role='caretaker' AND is_active=1 LIMIT 1`).get();
  if (!caretaker) return;

  const stats = helpers.getCompletionRate(caretaker.id, 7);
  const today = new Date();
  const weekAgo = new Date(today - 7 * 86400000);
  const fmt = d => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  const weekRange = `${fmt(weekAgo)} – ${fmt(today)}`;

  await emailService.sendWeeklyCaretakerReport(stats, weekRange);
}

// ─── JOB: MONTHLY EXPENSE REPORT ─────────────────────────────────
async function sendMonthlyReport() {
  const now = new Date();
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const summary = helpers.getMonthlyExpenseSummary(lastMonth.getFullYear(), lastMonth.getMonth() + 1);
  const monthName = lastMonth.toLocaleDateString('en-IN', { month: 'long' });
  await emailService.sendMonthlyExpenseReport(summary, monthName, lastMonth.getFullYear());
}

// ─── JOB: UPDATE GAMIFICATION STREAKS ────────────────────────────
function updateStreaks() {
  const db = getDb();
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  const caretaker = db.prepare(`SELECT * FROM users WHERE role='caretaker' AND is_active=1 LIMIT 1`).get();
  if (!caretaker) return;

  const stats = db.prepare(`SELECT * FROM caretaker_stats WHERE caretaker_id = ?`).get(caretaker.id);
  if (!stats) return;

  const yesterdayTasks = db.prepare(`
    SELECT COUNT(*) AS total, SUM(CASE WHEN status='done' THEN 1 ELSE 0 END) AS done,
    SUM(CASE WHEN leave_day=1 THEN 1 ELSE 0 END) AS leave
    FROM task_log WHERE caretaker_id = ? AND log_date = ?
  `).get(caretaker.id, yesterday);

  if (!yesterdayTasks || yesterdayTasks.total === 0) return;

  const wasLeave = yesterdayTasks.leave > 0;
  const allDone = !wasLeave && yesterdayTasks.done === yesterdayTasks.total;

  let newStreak = stats.current_streak;
  if (wasLeave) {
    // Leave day doesn't break streak but doesn't add either
  } else if (allDone) {
    newStreak += 1;
  } else {
    newStreak = 0; // Missed tasks — streak broken
  }

  // Award XP
  let xpGain = 0;
  if (allDone) xpGain = 10 + (newStreak >= 7 ? 5 : 0) + (newStreak >= 30 ? 10 : 0);

  // Check badges
  const badges = JSON.parse(stats.badges || '[]');
  if (newStreak >= 7 && !badges.includes('🌟 Week Warrior')) badges.push('🌟 Week Warrior');
  if (newStreak >= 30 && !badges.includes('🏆 Month Master')) badges.push('🏆 Month Master');
  if (newStreak >= 100 && !badges.includes('💎 Centurion')) badges.push('💎 Centurion');
  if (stats.total_tasks_done >= 500 && !badges.includes('✅ 500 Tasks')) badges.push('✅ 500 Tasks');

  db.prepare(`
    UPDATE caretaker_stats SET
      current_streak = ?,
      longest_streak = MAX(longest_streak, ?),
      total_tasks_done = total_tasks_done + ?,
      total_days_worked = total_days_worked + ?,
      badges = ?,
      xp_points = xp_points + ?,
      last_updated = datetime('now')
    WHERE caretaker_id = ?
  `).run(
    newStreak, newStreak,
    allDone ? yesterdayTasks.done : 0,
    allDone ? 1 : 0,
    JSON.stringify(badges),
    xpGain,
    caretaker.id
  );
}

// ─── REGISTER ALL CRON JOBS ───────────────────────────────────────
function startCronJobs() {
  // Read times from config
  const meterHour = helpers.getConfig('meter_reading_hour') || '10';
  const meterMin  = helpers.getConfig('meter_reading_minute') || '0';
  const weeklyDay = helpers.getConfig('weekly_report_day') || 'MON';
  const weeklyHr  = helpers.getConfig('weekly_report_hour') || '8';
  const monthlyDay = helpers.getConfig('monthly_report_day') || '1';
  const monthlyHr  = helpers.getConfig('monthly_report_hour') || '9';

  // Day mapping for cron
  const dayMap = { SUN:0, MON:1, TUE:2, WED:3, THU:4, FRI:5, SAT:6 };
  const cronDay = dayMap[weeklyDay] ?? 1;

  // Midnight: generate today's tasks
  cron.schedule('0 0 * * *', () => {
    console.log('[CRON] Generating daily tasks...');
    generateDailyTasks();
    updateStreaks();
  });

  // Meter reading reminder
  cron.schedule(`${meterMin} ${meterHour} * * *`, async () => {
    console.log('[CRON] Checking meter reading...');
    await checkMeterReading();
  });

  // Service & bill checks — daily at 8am
  cron.schedule('0 8 * * *', async () => {
    await checkServiceAlerts();
    await checkBillReminders();
    await checkGasAlerts();
  });

  // Weekly caretaker report
  cron.schedule(`0 ${weeklyHr} * * ${cronDay}`, async () => {
    console.log('[CRON] Sending weekly report...');
    await sendWeeklyReport();
  });

  // Monthly expense report
  cron.schedule(`0 ${monthlyHr} ${monthlyDay} * *`, async () => {
    console.log('[CRON] Sending monthly report...');
    await sendMonthlyReport();
  });

  console.log(`✅ Cron jobs started:`);
  console.log(`   Daily tasks: midnight`);
  console.log(`   Meter reminder: ${meterHour}:${meterMin}`);
  console.log(`   Weekly report: ${weeklyDay} ${weeklyHr}:00`);
  console.log(`   Monthly report: Day ${monthlyDay} ${monthlyHr}:00`);
}

// Run on startup
function runStartupTasks() {
  generateDailyTasks(); // Ensure today's tasks exist if server restarts mid-day
}

module.exports = { startCronJobs, runStartupTasks, generateDailyTasks };
