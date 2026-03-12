// backend/server.js
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const { migrate, seed } = require("./src/db");
const routes = require("./src/routes/api");
const {
  startCronJobs,
  runStartupTasks,
} = require("./src/services/cronService");

const app = express();
const PORT = process.env.PORT || 4000;

// ─── MIDDLEWARE ───────────────────────────────────────────────────
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
  }),
);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Serve uploads statically
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Health check
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    version: "1.0.0",
  });
});

// API routes
app.use("/api", routes);

// Error handler
app.use((err, req, res, next) => {
  console.error("[ERROR]", err.message);
  if (err.code === "LIMIT_FILE_SIZE")
    return res.status(413).json({ error: "File too large (max 15MB)" });
  res.status(500).json({ error: err.message || "Internal server error" });
});

// ─── STARTUP ─────────────────────────────────────────────────────
async function start() {
  try {
    console.log("🚀 Starting Bungalow Manager Backend...");

    // Initialize database
    migrate();

    // Seed if first run (checks for existing data)
    const { getDb } = require("./src/db");
    const db = getDb();
    const userCount = db.prepare(`SELECT COUNT(*) AS count FROM users`).get();
    if (userCount.count === 0) {
      seed();
    }

    // Start scheduled jobs
    startCronJobs();
    runStartupTasks();

    app.listen(PORT, () => {
      console.log(`\n✅ Server running on http://localhost:${PORT}`);
      console.log(`   API: http://localhost:${PORT}/api`);
      console.log(`   Health: http://localhost:${PORT}/health\n`);
    });
  } catch (err) {
    console.error("❌ Startup failed:", err);
    process.exit(1);
  }
}

start();
