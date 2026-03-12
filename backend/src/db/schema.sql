-- ============================================================
-- BUNGALOW MANAGER — Complete SQLite Schema
-- DB: SQLite (better-sqlite3) — free, file-based, zero infra
-- ============================================================

PRAGMA journal_mode = WAL;      -- Better concurrent read/write
PRAGMA foreign_keys = ON;
PRAGMA cache_size = -32000;     -- 32MB cache

-- ─── USERS ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id          TEXT PRIMARY KEY,          -- UUID
  name        TEXT NOT NULL,
  email       TEXT UNIQUE NOT NULL,
  password    TEXT NOT NULL,             -- bcrypt hash
  role        TEXT NOT NULL CHECK(role IN ('owner','caretaker')),
  phone       TEXT,
  avatar_url  TEXT,
  is_active   INTEGER DEFAULT 1,
  created_at  TEXT DEFAULT (datetime('now')),
  updated_at  TEXT DEFAULT (datetime('now'))
);

-- ─── OWNER MAILING LIST ───────────────────────────────────────────
-- Multiple owners can receive reports and alerts
CREATE TABLE IF NOT EXISTS mailing_list (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  email      TEXT UNIQUE NOT NULL,
  is_active  INTEGER DEFAULT 1,
  added_by   TEXT REFERENCES users(id),
  created_at TEXT DEFAULT (datetime('now'))
);

-- ─── SYSTEM CONFIG ────────────────────────────────────────────────
-- All configurable values stored as key-value; editable in-app
CREATE TABLE IF NOT EXISTS config (
  key         TEXT PRIMARY KEY,
  value       TEXT NOT NULL,
  label       TEXT,              -- human-readable label for settings UI
  type        TEXT DEFAULT 'text' CHECK(type IN ('text','number','time','boolean','json')),
  category    TEXT DEFAULT 'general',
  updated_at  TEXT DEFAULT (datetime('now')),
  updated_by  TEXT REFERENCES users(id)
);

-- ─── TASK TEMPLATES ───────────────────────────────────────────────
-- Owner-managed list of recurring task types
CREATE TABLE IF NOT EXISTS task_templates (
  id           TEXT PRIMARY KEY,
  name_en      TEXT NOT NULL,
  name_mr      TEXT NOT NULL,         -- Marathi translation
  category     TEXT DEFAULT 'cleaning',
  icon         TEXT DEFAULT '✅',
  requires_photo INTEGER DEFAULT 1,
  is_active    INTEGER DEFAULT 1,
  created_by   TEXT REFERENCES users(id),
  created_at   TEXT DEFAULT (datetime('now'))
);

-- ─── SCHEDULED / CUSTOM TASKS ─────────────────────────────────────
-- Owner can add one-off or recurring tasks with specific dates
CREATE TABLE IF NOT EXISTS task_schedule (
  id              TEXT PRIMARY KEY,
  template_id     TEXT REFERENCES task_templates(id),
  custom_name_en  TEXT,               -- if not from template
  custom_name_mr  TEXT,
  scheduled_date  TEXT NOT NULL,      -- YYYY-MM-DD; NULL = every day
  recurrence      TEXT DEFAULT 'daily' CHECK(recurrence IN ('daily','weekly','monthly','once')),
  recurrence_days TEXT,               -- JSON array for weekly: ["MON","WED"]
  notes_en        TEXT,
  notes_mr        TEXT,
  created_by      TEXT REFERENCES users(id),
  created_at      TEXT DEFAULT (datetime('now'))
);

-- ─── DAILY TASK LOG ───────────────────────────────────────────────
-- Actual task completions with photo proofs
CREATE TABLE IF NOT EXISTS task_log (
  id              TEXT PRIMARY KEY,
  schedule_id     TEXT REFERENCES task_schedule(id),
  template_id     TEXT REFERENCES task_templates(id),
  task_name_en    TEXT NOT NULL,
  task_name_mr    TEXT,
  log_date        TEXT NOT NULL,      -- YYYY-MM-DD
  status          TEXT DEFAULT 'pending' CHECK(status IN ('pending','done','skipped','leave')),
  completed_at    TEXT,
  caretaker_id    TEXT REFERENCES users(id),
  notes           TEXT,
  leave_day       INTEGER DEFAULT 0, -- 1 if caretaker was on leave
  created_at      TEXT DEFAULT (datetime('now'))
);

-- ─── TASK PROOF PHOTOS ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS task_proofs (
  id          TEXT PRIMARY KEY,
  task_log_id TEXT REFERENCES task_log(id) ON DELETE CASCADE,
  photo_url   TEXT NOT NULL,
  photo_hash  TEXT,                  -- MD5 of file to detect duplicate photos
  uploaded_at TEXT DEFAULT (datetime('now')),
  flagged     INTEGER DEFAULT 0,     -- 1 = suspected duplicate
  flag_reason TEXT
);

-- ─── CARETAKER LEAVE ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS leaves (
  id           TEXT PRIMARY KEY,
  caretaker_id TEXT REFERENCES users(id),
  leave_date   TEXT NOT NULL,         -- YYYY-MM-DD
  marked_by    TEXT REFERENCES users(id),  -- owner marks leave
  reason       TEXT,
  created_at   TEXT DEFAULT (datetime('now'))
);

-- ─── ELECTRICITY METER READINGS ───────────────────────────────────
CREATE TABLE IF NOT EXISTS meter_readings (
  id              TEXT PRIMARY KEY,
  reading_date    TEXT NOT NULL UNIQUE,  -- YYYY-MM-DD
  reading_value   REAL NOT NULL,         -- kWh
  photo_url       TEXT,
  photo_hash      TEXT,
  caretaker_id    TEXT REFERENCES users(id),
  is_leave_day    INTEGER DEFAULT 0,
  interpolated    INTEGER DEFAULT 0,     -- auto-calculated if leave
  units_consumed  REAL,                  -- vs previous day
  estimated_cost  REAL,                  -- units * per_unit_rate
  notes           TEXT,
  uploaded_at     TEXT DEFAULT (datetime('now'))
);

-- ─── HOUSE INVENTORY / ITEMS ──────────────────────────────────────
-- Electronics, plants, furniture, appliances etc.
CREATE TABLE IF NOT EXISTS inventory_items (
  id                 TEXT PRIMARY KEY,
  name               TEXT NOT NULL,
  category           TEXT DEFAULT 'general',  -- electronics/plant/furniture/appliance/other
  description        TEXT,
  photo_url          TEXT,
  purchase_date      TEXT,
  purchase_cost      REAL,
  purchase_bill_url  TEXT,
  location           TEXT,               -- e.g. "Floor 2 - Bedroom"
  condition          TEXT DEFAULT 'good' CHECK(condition IN ('good','fair','needs_repair','discarded')),
  next_service_date  TEXT,               -- auto-alert
  service_interval_days INTEGER,         -- e.g. 180 for 6-monthly
  serial_number      TEXT,
  brand              TEXT,
  warranty_expiry    TEXT,
  notes              TEXT,
  added_by           TEXT REFERENCES users(id),
  is_active          INTEGER DEFAULT 1,
  created_at         TEXT DEFAULT (datetime('now')),
  updated_at         TEXT DEFAULT (datetime('now'))
);

-- ─── ITEM SERVICE LOG ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS item_service_log (
  id            TEXT PRIMARY KEY,
  item_id       TEXT REFERENCES inventory_items(id) ON DELETE CASCADE,
  service_date  TEXT NOT NULL,
  service_type  TEXT,                -- 'routine','repair','replacement'
  description   TEXT,
  cost          REAL,
  technician    TEXT,
  invoice_url   TEXT,
  next_due_date TEXT,               -- updates item's next_service_date
  logged_by     TEXT REFERENCES users(id),
  created_at    TEXT DEFAULT (datetime('now'))
);

-- ─── EXPENSES ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS expenses (
  id           TEXT PRIMARY KEY,
  category     TEXT NOT NULL CHECK(category IN (
                 'electricity','grocery','repair','purchase',
                 'salary','wifi','society_maintenance',
                 'water_bill','property_tax','gas_cylinder','other'
               )),
  amount       REAL NOT NULL,
  description  TEXT,
  expense_date TEXT NOT NULL,
  bill_url     TEXT,
  bill_hash    TEXT,
  item_id      TEXT REFERENCES inventory_items(id),   -- linked item if repair/purchase
  logged_by    TEXT REFERENCES users(id),
  verified     INTEGER DEFAULT 0,
  notes        TEXT,
  created_at   TEXT DEFAULT (datetime('now'))
);

-- ─── RECURRING BILLS ──────────────────────────────────────────────
-- WiFi, society, water, tax etc. with configurable due dates
CREATE TABLE IF NOT EXISTS recurring_bills (
  id              TEXT PRIMARY KEY,
  name            TEXT NOT NULL,
  category        TEXT NOT NULL,
  amount          REAL,              -- expected amount (editable)
  due_day         INTEGER,           -- day of month (1-31)
  due_month       INTEGER,           -- NULL = monthly; set for annual (1-12)
  frequency       TEXT DEFAULT 'monthly' CHECK(frequency IN ('monthly','quarterly','annually')),
  remind_days_before INTEGER DEFAULT 5,
  last_paid_date  TEXT,
  last_paid_amount REAL,
  is_active       INTEGER DEFAULT 1,
  notes           TEXT,
  created_at      TEXT DEFAULT (datetime('now'))
);

-- ─── BILL PAYMENTS ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS bill_payments (
  id              TEXT PRIMARY KEY,
  bill_id         TEXT REFERENCES recurring_bills(id),
  paid_date       TEXT NOT NULL,
  amount          REAL NOT NULL,
  bill_url        TEXT,
  notes           TEXT,
  logged_by       TEXT REFERENCES users(id),
  created_at      TEXT DEFAULT (datetime('now'))
);

-- ─── GAS CYLINDERS ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS gas_cylinders (
  id             TEXT PRIMARY KEY,
  cylinder_no    INTEGER NOT NULL CHECK(cylinder_no IN (1,2)),
  empty_date     TEXT,               -- when it ran out
  refill_date    TEXT,               -- when it was refilled
  refill_cost    REAL,
  bill_url       TEXT,
  notes          TEXT,
  logged_by      TEXT REFERENCES users(id),
  created_at     TEXT DEFAULT (datetime('now'))
);

-- ─── DAILY REGISTER ───────────────────────────────────────────────
-- Items used/consumed daily (dustbin bags, tissue, cleaning supplies etc.)
CREATE TABLE IF NOT EXISTS daily_register (
  id           TEXT PRIMARY KEY,
  entry_date   TEXT NOT NULL,
  item_name    TEXT NOT NULL,
  category     TEXT DEFAULT 'consumable',
  quantity     REAL,
  unit         TEXT,                   -- pieces/rolls/litres/kg
  cost         REAL,
  description  TEXT,
  photo_url    TEXT,
  logged_by    TEXT REFERENCES users(id),
  created_at   TEXT DEFAULT (datetime('now'))
);

-- ─── CARETAKER SHOPPING REQUESTS ─────────────────────────────────
-- Items caretaker needs owners to buy/send
CREATE TABLE IF NOT EXISTS shopping_requests (
  id           TEXT PRIMARY KEY,
  item_name    TEXT NOT NULL,
  description  TEXT,
  quantity     TEXT,
  urgency      TEXT DEFAULT 'normal' CHECK(urgency IN ('low','normal','urgent')),
  photo_url    TEXT,
  status       TEXT DEFAULT 'pending' CHECK(status IN ('pending','acknowledged','purchased','delivered')),
  requested_by TEXT REFERENCES users(id),
  notes_owner  TEXT,                  -- owner can add notes
  created_at   TEXT DEFAULT (datetime('now')),
  updated_at   TEXT DEFAULT (datetime('now'))
);

-- ─── DISCARDED ITEMS ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS discarded_items (
  id            TEXT PRIMARY KEY,
  item_name     TEXT NOT NULL,
  item_id       TEXT REFERENCES inventory_items(id), -- if from inventory
  discard_date  TEXT NOT NULL,
  reason        TEXT,
  voice_note_url TEXT,
  photo_url     TEXT,
  discard_type  TEXT DEFAULT 'worn_out' CHECK(discard_type IN (
                  'worn_out','broken','damaged_by_guest',
                  'damaged_during_cleaning','expired','other'
                )),
  replacement_needed INTEGER DEFAULT 0,
  logged_by     TEXT REFERENCES users(id),
  created_at    TEXT DEFAULT (datetime('now'))
);

-- ─── NOTIFICATIONS ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS notifications (
  id           TEXT PRIMARY KEY,
  type         TEXT NOT NULL,          -- 'alert','reminder','report','info'
  title        TEXT NOT NULL,
  body         TEXT,
  recipient_id TEXT REFERENCES users(id),
  is_read      INTEGER DEFAULT 0,
  sent_email   INTEGER DEFAULT 0,
  related_id   TEXT,                   -- ID of related record
  related_type TEXT,                   -- table name
  created_at   TEXT DEFAULT (datetime('now'))
);

-- ─── GAMIFICATION / STREAKS ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS caretaker_stats (
  id              TEXT PRIMARY KEY,
  caretaker_id    TEXT REFERENCES users(id) UNIQUE,
  current_streak  INTEGER DEFAULT 0,   -- consecutive full-completion days
  longest_streak  INTEGER DEFAULT 0,
  total_tasks_done INTEGER DEFAULT 0,
  total_days_worked INTEGER DEFAULT 0,
  badges          TEXT DEFAULT '[]',   -- JSON array of earned badges
  xp_points       INTEGER DEFAULT 0,
  last_updated    TEXT DEFAULT (datetime('now'))
);

-- ─── INDEXES ─────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_task_log_date ON task_log(log_date);
CREATE INDEX IF NOT EXISTS idx_task_log_status ON task_log(status);
CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(expense_date);
CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category);
CREATE INDEX IF NOT EXISTS idx_meter_date ON meter_readings(reading_date);
CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON notifications(recipient_id, is_read);
CREATE INDEX IF NOT EXISTS idx_inventory_category ON inventory_items(category);
CREATE INDEX IF NOT EXISTS idx_leaves_date ON leaves(leave_date);
