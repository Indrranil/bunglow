// backend/src/db/index.js
// SQLite via better-sqlite3 — synchronous, fast, zero config
const Database = require("better-sqlite3");
const path = require("path");
const fs = require("fs");

const DB_PATH =
  process.env.DB_PATH || path.join(__dirname, "../../../data/bungalow.db");
const SCHEMA_PATH = path.join(__dirname, "schema.sql");
const SEED_PATH = path.join(__dirname, "seed.sql");

// Ensure data directory exists
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
fs.mkdirSync(path.join(__dirname, "../../../uploads"), { recursive: true });

let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH, {
      verbose: process.env.NODE_ENV === "development" ? console.log : null,
    });
    db.pragma("journal_mode = WAL");
    db.pragma("foreign_keys = ON");
    db.pragma("cache_size = -32000");
  }
  return db;
}

function migrate() {
  const db = getDb();
  const schema = fs.readFileSync(SCHEMA_PATH, "utf8");

  console.log("Using DB:", DB_PATH);
  console.log("Using schema:", SCHEMA_PATH);

  try {
    db.exec(schema);

    const tables = db
      .prepare(
        `
      SELECT name
      FROM sqlite_master
      WHERE type='table'
      ORDER BY name
    `,
      )
      .all();

    console.log("Tables after migrate:", tables);
    console.log("✅ Schema migrated");
  } catch (e) {
    console.error("❌ Schema migration failed:", e.message);
    throw e;
  }
}

function seed() {
  const db = getDb();

  const bcrypt = require("bcryptjs");
  const { v4: uuidv4 } = require("uuid");

  const users = [
    {
      id: uuidv4(),
      name: "Owner",
      email: "owner@bungalow.local",
      password: bcrypt.hashSync("admin123", 10),
      role: "owner",
    },
    {
      id: uuidv4(),
      name: "Ramesh",
      email: "caretaker@bungalow.local",
      password: bcrypt.hashSync("care123", 10),
      role: "caretaker",
    },
  ];

  const insertUser = db.prepare(`
    INSERT OR IGNORE INTO users (id, name, email, password, role)
    VALUES (@id, @name, @email, @password, @role)
  `);

  const seedAll = db.transaction(() => {
    users.forEach((u) => insertUser.run(u));

    const seedSql = fs.readFileSync(SEED_PATH, "utf8");
    try {
      db.exec(seedSql);
    } catch (e) {
      console.error("❌ Seed SQL failed:", e.message);
      throw e;
    }
  });

  seedAll();

  const caretaker = db
    .prepare(`SELECT id FROM users WHERE role='caretaker' LIMIT 1`)
    .get();
  if (caretaker) {
    db.prepare(
      `INSERT OR IGNORE INTO caretaker_stats (id, caretaker_id) VALUES (?, ?)`,
    ).run(uuidv4(), caretaker.id);
  }

  console.log("✅ Database seeded");
  console.log("   Owner login:     owner@bungalow.local / admin123");
  console.log("   Caretaker login: caretaker@bungalow.local / care123");
}

// ─── HELPERS ─────────────────────────────────────────────────────
const helpers = {
  getConfig(key) {
    const db = getDb();
    const row = db.prepare(`SELECT value FROM config WHERE key = ?`).get(key);
    return row ? row.value : null;
  },
  setConfig(key, value, updatedBy = null) {
    const db = getDb();
    db.prepare(
      `UPDATE config SET value = ?, updated_at = datetime('now'), updated_by = ? WHERE key = ?`,
    ).run(String(value), updatedBy, key);
  },
  getAllConfig() {
    const db = getDb();
    return db.prepare(`SELECT * FROM config ORDER BY category, key`).all();
  },
  getMailingList() {
    const db = getDb();
    return db.prepare(`SELECT * FROM mailing_list WHERE is_active = 1`).all();
  },

  // Today's tasks for caretaker — respects recurrence and leave
  getTodayTasks(date) {
    const db = getDb();
    const dayName = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"][
      new Date(date).getDay()
    ];
    return db
      .prepare(
        `
      SELECT ts.*, tt.name_en, tt.name_mr, tt.icon, tt.requires_photo, tt.category,
             COALESCE(ts.custom_name_en, tt.name_en) AS display_name_en,
             COALESCE(ts.custom_name_mr, tt.name_mr) AS display_name_mr,
             tl.status, tl.id AS log_id
      FROM task_schedule ts
      LEFT JOIN task_templates tt ON ts.template_id = tt.id
      LEFT JOIN task_log tl ON tl.schedule_id = ts.id AND tl.log_date = ?
      WHERE (
        (ts.recurrence = 'daily')
        OR (ts.recurrence = 'weekly' AND json_each.value = ?)
        OR (ts.recurrence = 'once' AND ts.scheduled_date = ?)
        OR (ts.recurrence = 'monthly' AND strftime('%d', ts.scheduled_date) = strftime('%d', ?))
      )
      ORDER BY tt.category, ts.id
    `,
      )
      .all(date, dayName, date, date);
  },

  // Duplicate photo detection — store hash on upload
  isPhotoDuplicate(hash, daysBack = 7) {
    const db = getDb();
    const cutoff = new Date(Date.now() - daysBack * 86400000)
      .toISOString()
      .split("T")[0];
    const existing = db
      .prepare(
        `
      SELECT tp.*, tl.log_date FROM task_proofs tp
      JOIN task_log tl ON tp.task_log_id = tl.id
      WHERE tp.photo_hash = ? AND tl.log_date >= ?
    `,
      )
      .get(hash, cutoff);
    return !!existing;
  },

  // Gas cylinder logic — can refill?
  canRefillCylinder(cylinderNo) {
    const db = getDb();
    const minGapDays = parseInt(
      helpers.getConfig("gas_cylinder_min_gap_days") || 15,
    );
    // Find last refill of OTHER cylinder
    const other = db
      .prepare(
        `
      SELECT refill_date FROM gas_cylinders
      WHERE cylinder_no != ? AND refill_date IS NOT NULL
      ORDER BY refill_date DESC LIMIT 1
    `,
      )
      .get(cylinderNo);
    if (!other || !other.refill_date) return { canRefill: true, reason: null };
    const daysSince = Math.floor(
      (Date.now() - new Date(other.refill_date)) / 86400000,
    );
    if (daysSince < minGapDays) {
      return {
        canRefill: false,
        reason: `Must wait ${minGapDays - daysSince} more days (min ${minGapDays}d gap between cylinder refills)`,
        canRefillOn: new Date(
          new Date(other.refill_date).getTime() + minGapDays * 86400000,
        )
          .toISOString()
          .split("T")[0],
      };
    }
    return { canRefill: true, reason: null };
  },

  // Next gas cylinder refill prediction
  getGasStatus() {
    const db = getDb();
    const avgDays = parseInt(
      helpers.getConfig("gas_cylinder_avg_duration_days") || 60,
    );
    const cylinders = db
      .prepare(
        `
      SELECT * FROM gas_cylinders ORDER BY cylinder_no, created_at DESC
    `,
      )
      .all();
    // Group by cylinder_no, pick latest
    const latest = {};
    cylinders.forEach((c) => {
      if (!latest[c.cylinder_no]) latest[c.cylinder_no] = c;
    });
    return Object.values(latest).map((c) => ({
      ...c,
      predictedEmpty: c.refill_date
        ? new Date(new Date(c.refill_date).getTime() + avgDays * 86400000)
            .toISOString()
            .split("T")[0]
        : null,
      canRefill: helpers.canRefillCylinder(c.cylinder_no),
    }));
  },

  // Monthly expense summary
  getMonthlyExpenseSummary(year, month) {
    const db = getDb();
    const monthStr = `${year}-${String(month).padStart(2, "0")}`;
    return db
      .prepare(
        `
      SELECT category, SUM(amount) AS total, COUNT(*) AS count
      FROM expenses
      WHERE strftime('%Y-%m', expense_date) = ?
      GROUP BY category
    `,
      )
      .all(monthStr);
  },

  // Caretaker completion rate
  getCompletionRate(caretakerId, days = 30) {
    const db = getDb();
    const cutoff = new Date(Date.now() - days * 86400000)
      .toISOString()
      .split("T")[0];
    return db
      .prepare(
        `
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN status = 'done' THEN 1 ELSE 0 END) AS done,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
        SUM(CASE WHEN leave_day = 1 THEN 1 ELSE 0 END) AS leave_days
      FROM task_log
      WHERE caretaker_id = ? AND log_date >= ?
    `,
      )
      .get(caretakerId, cutoff);
  },
};

module.exports = { getDb, migrate, seed, helpers };
