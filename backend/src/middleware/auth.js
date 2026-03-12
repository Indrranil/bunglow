// backend/src/middleware/auth.js
const jwt = require('jsonwebtoken');
const { getDb } = require('../db');

function authMiddleware(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }
  try {
    const token = header.slice(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev_secret');
    // Verify user still active
    const db = getDb();
    const user = db.prepare(`SELECT id, name, email, role, is_active FROM users WHERE id = ?`).get(decoded.userId);
    if (!user || !user.is_active) return res.status(401).json({ error: 'User not found or inactive' });
    req.user = user;
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

function ownerOnly(req, res, next) {
  if (req.user?.role !== 'owner') {
    return res.status(403).json({ error: 'Owner access required' });
  }
  next();
}

function caretakerOnly(req, res, next) {
  if (req.user?.role !== 'caretaker') {
    return res.status(403).json({ error: 'Caretaker access required' });
  }
  next();
}

module.exports = { authMiddleware, ownerOnly, caretakerOnly };
