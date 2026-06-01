// middleware/auth.js
const jwt = require('jsonwebtoken');
const db = require('../models/database');

const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const staff = db.prepare('SELECT * FROM staff WHERE id = ? AND active = 1').get(decoded.id);
    if (!staff) return res.status(401).json({ error: 'Invalid token' });
    req.user = staff;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Token expired or invalid' });
  }
};

const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
};

const requireStaff = (roles = []) => (req, res, next) => {
  if (roles.length && !roles.includes(req.user.role)) {
    return res.status(403).json({ error: 'Insufficient permissions' });
  }
  next();
};

module.exports = { authenticate, requireAdmin, requireStaff };
