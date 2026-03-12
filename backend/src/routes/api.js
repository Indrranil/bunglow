const express = require("express");
const router = express.Router();
const { getDb } = require("../db");

// Example API route
router.get("/status", (req, res) => {
  res.json({ status: "API running", time: new Date().toISOString() });
});

// Example: list users
router.get("/users", (req, res) => {
  try {
    const db = getDb();
    const users = db.prepare("SELECT id, name, email, role FROM users").all();
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
