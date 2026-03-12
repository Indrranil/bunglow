-- ============================================================
-- SEED DATA — Default config, tasks, users, bills, gas
-- Run: npm run seed
-- ============================================================

-- ─── SYSTEM CONFIG ────────────────────────────────────────────────
INSERT OR IGNORE INTO config (key, value, label, type, category) VALUES
  -- Electricity
  ('electricity_rate_per_unit', '9', 'Electricity Rate (₹/unit)', 'number', 'electricity'),
  ('meter_reading_hour', '10', 'Meter Reading Reminder Hour (0-23)', 'number', 'electricity'),
  ('meter_reading_minute', '0', 'Meter Reading Reminder Minute', 'number', 'electricity'),

  -- Notifications
  ('pre_service_alert_days', '3', 'Days Before Service to Alert', 'number', 'notifications'),
  ('bill_reminder_days_before', '5', 'Days Before Bill Due to Remind', 'number', 'notifications'),
  ('weekly_report_day', 'MON', 'Weekly Caretaker Report Day', 'text', 'notifications'),
  ('weekly_report_hour', '8', 'Weekly Report Send Hour', 'number', 'notifications'),
  ('monthly_report_day', '1', 'Monthly Expense Report Day', 'number', 'notifications'),
  ('monthly_report_hour', '9', 'Monthly Report Send Hour', 'number', 'notifications'),

  -- Gas
  ('gas_cylinder_min_gap_days', '15', 'Min Days Between Cylinder Refills', 'number', 'gas'),
  ('gas_cylinder_avg_duration_days', '60', 'Avg Cylinder Duration (days)', 'number', 'gas'),
  ('gas_cylinders_count', '2', 'Number of Gas Cylinders', 'number', 'gas'),

  -- Caretaker
  ('caretaker_salary', '18000', 'Caretaker Monthly Salary (₹)', 'number', 'payroll'),
  ('salary_pay_day', '1', 'Salary Payment Day of Month', 'number', 'payroll'),
  ('duplicate_photo_threshold', '95', 'Duplicate Photo Similarity % Threshold', 'number', 'integrity'),

  -- General
  ('property_name', 'Bungalow Manager', 'Property Name', 'text', 'general'),
  ('timezone', 'Asia/Kolkata', 'Timezone', 'text', 'general'),
  ('app_language_default', 'en', 'Default App Language', 'text', 'general');

-- ─── DEFAULT TASK TEMPLATES ───────────────────────────────────────
INSERT OR IGNORE INTO task_templates (id, name_en, name_mr, category, icon, requires_photo) VALUES
  ('tpl-001', 'Sweep all 3 floors',         'तीन मजले झाडा',              'cleaning',    '🧹', 1),
  ('tpl-002', 'Mop ground floor',            'खालचा मजला पुसा',            'cleaning',    '🫧', 1),
  ('tpl-003', 'Clean all bathrooms',         'स्वच्छतागृहे साफ करा',       'cleaning',    '🚿', 1),
  ('tpl-004', 'Water garden plants',         'बागेला पाणी द्या',           'garden',      '🌿', 1),
  ('tpl-005', 'Upload electricity meter',    'वीज मीटर फोटो टाका',         'utility',     '⚡', 1),
  ('tpl-006', 'Wipe kitchen counters',       'स्वयंपाकघर पुसा',            'cleaning',    '🍳', 1),
  ('tpl-007', 'Clean staircase & railings',  'जिना साफ करा',               'cleaning',    '🪜', 1),
  ('tpl-008', 'Dust all furniture',          'फर्निचर झटका',               'cleaning',    '🪑', 1),
  ('tpl-009', 'Check garden plants health',  'झाडांची तपासणी करा',         'garden',      '🌱', 1),
  ('tpl-010', 'Empty all dustbins',          'कचरापेट्या रिकाम्या करा',    'cleaning',    '🗑️', 0),
  ('tpl-011', 'Clean balconies',             'गॅलऱ्या साफ करा',            'cleaning',    '🌅', 1),
  ('tpl-012', 'Wipe glass windows & doors',  'काच दरवाजे पुसा',            'cleaning',    '🪟', 1);

-- ─── DEFAULT TASK SCHEDULE (daily recurring) ─────────────────────
INSERT OR IGNORE INTO task_schedule (id, template_id, scheduled_date, recurrence) VALUES
  ('sch-001', 'tpl-001', '2020-01-01', 'daily'),
  ('sch-002', 'tpl-002', '2020-01-01', 'daily'),
  ('sch-003', 'tpl-003', '2020-01-01', 'daily'),
  ('sch-004', 'tpl-004', '2020-01-01', 'daily'),
  ('sch-005', 'tpl-005', '2020-01-01', 'daily'),
  ('sch-006', 'tpl-006', '2020-01-01', 'daily'),
  ('sch-007', 'tpl-007', '2020-01-01', 'weekly'),
  ('sch-008', 'tpl-008', '2020-01-01', 'weekly'),
  ('sch-009', 'tpl-009', '2020-01-01', 'daily'),
  ('sch-010', 'tpl-010', '2020-01-01', 'daily'),
  ('sch-011', 'tpl-011', '2020-01-01', 'weekly'),
  ('sch-012', 'tpl-012', '2020-01-01', 'weekly');

-- ─── RECURRING BILLS ─────────────────────────────────────────────
INSERT OR IGNORE INTO recurring_bills (id, name, category, amount, due_day, frequency, remind_days_before) VALUES
  ('bill-001', 'WiFi Bill',              'wifi',                 999,   1,  'monthly',   5),
  ('bill-002', 'Society Maintenance',    'society_maintenance',  3500,  5,  'monthly',   7),
  ('bill-003', 'Water Bill',             'water_bill',           500,   15, 'monthly',   5),
  ('bill-004', 'Property Tax (Annual)',  'property_tax',         15000, 1,  'annually',  15);

-- ─── GAS CYLINDER RECORDS (as per your data) ─────────────────────
INSERT OR IGNORE INTO gas_cylinders (id, cylinder_no, empty_date, refill_date, notes) VALUES
  ('gas-001', 1, '2026-03-02', '2026-03-03', 'Cylinder 1 - refilled day after empty'),
  ('gas-002', 2, '2026-03-05', NULL,          'Cylinder 2 - empty 05/03/2026, cannot refill until 2026-03-18 (15d after C1 refill on 03/03)');

-- ─── DEFAULT MAILING LIST ─────────────────────────────────────────
-- (Replace with actual owner emails)
INSERT OR IGNORE INTO mailing_list (id, name, email, is_active) VALUES
  ('mail-001', 'Primary Owner', 'owner@example.com', 1);

-- ─── INVENTORY SAMPLE DATA ────────────────────────────────────────
INSERT OR IGNORE INTO inventory_items 
  (id, name, category, location, condition, service_interval_days, next_service_date, notes) VALUES
  ('inv-001', 'AC Unit - Floor 1',    'appliance', 'Floor 1 - Living Room', 'good', 180, '2026-09-01', 'Split AC 1.5 ton'),
  ('inv-002', 'AC Unit - Floor 2',    'appliance', 'Floor 2 - Bedroom',     'good', 180, '2026-09-01', 'Split AC 1.5 ton'),
  ('inv-003', 'Geyser - Floor 1',     'appliance', 'Floor 1 - Bathroom',    'good', 365, '2027-01-01', '25L Havells'),
  ('inv-004', 'Water Purifier',       'appliance', 'Kitchen',               'good', 180, '2026-08-01', 'RO+UV filter change due'),
  ('inv-005', 'Garden Water Pump',    'appliance', 'Garden',                'good', 365, '2027-01-01', 'Submersible pump'),
  ('inv-006', 'Rose Bush (East Bed)', 'plant',     'Garden - East',         'good', NULL, NULL,        'Red roses - water daily'),
  ('inv-007', 'Bougainvillea',        'plant',     'Garden - North Wall',   'good', NULL, NULL,        'Seasonal pruning needed');
