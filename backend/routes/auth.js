// routes/auth.js
const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const db = require('../models/database');
const { authenticate, requireAdmin } = require('../middleware/auth');

// POST /api/auth/login - email+password login (admin/employee)
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ error: 'Email and password required' });

  const staff = db.prepare('SELECT * FROM staff WHERE email = ? AND active = 1').get(email.toLowerCase().trim());
  if (!staff)
    return res.status(401).json({ error: 'Invalid credentials' });

  const valid = bcrypt.compareSync(password, staff.password_hash);
  if (!valid)
    return res.status(401).json({ error: 'Invalid credentials' });

  const token = jwt.sign(
    { id: staff.id, role: staff.role, name: staff.name },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
  );

  res.json({
    token,
    user: { id: staff.id, name: staff.name, email: staff.email, role: staff.role, event_id: staff.event_id }
  });
});

// POST /api/auth/pin-login - PIN login for security staff (fast check-in mode)
router.post('/pin-login', (req, res) => {
  const { name, pin } = req.body;
  if (!name || !pin)
    return res.status(400).json({ error: 'Name and PIN required' });

  const staff = db.prepare(
    "SELECT * FROM staff WHERE LOWER(name) = LOWER(?) AND pin = ? AND active = 1"
  ).get(name.trim(), pin);

  if (!staff)
    return res.status(401).json({ error: 'Invalid name or PIN' });

  const token = jwt.sign(
    { id: staff.id, role: staff.role, name: staff.name },
    process.env.JWT_SECRET,
    { expiresIn: '12h' }
  );

  res.json({
    token,
    user: { id: staff.id, name: staff.name, role: staff.role, event_id: staff.event_id }
  });
});

// GET /api/auth/me
router.get('/me', authenticate, (req, res) => {
  const { password_hash, ...safe } = req.user;
  res.json(safe);
});

// POST /api/auth/staff - create staff (admin only)
router.post('/staff', authenticate, requireAdmin, (req, res) => {
  const { name, email, password, role, pin, event_id } = req.body;
  if (!name || !email || !password || !pin)
    return res.status(400).json({ error: 'name, email, password, pin required' });

  const validRoles = ['admin', 'employee', 'security'];
  if (!validRoles.includes(role))
    return res.status(400).json({ error: 'Invalid role' });

  const existing = db.prepare('SELECT id FROM staff WHERE email = ?').get(email.toLowerCase());
  if (existing)
    return res.status(409).json({ error: 'Email already in use' });

  const id = uuidv4();
  const hash = bcrypt.hashSync(password, 10);
  db.prepare(
    'INSERT INTO staff (id, name, email, password_hash, role, pin, event_id) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(id, name, email.toLowerCase(), hash, role, pin, event_id || null);

  res.status(201).json({ id, name, email: email.toLowerCase(), role, pin, event_id });
});

// GET /api/auth/staff - list all staff (admin only)
router.get('/staff', authenticate, requireAdmin, (req, res) => {
  const staff = db.prepare('SELECT id, name, email, role, pin, event_id, active, created_at FROM staff').all();
  res.json(staff);
});

// PATCH /api/auth/staff/:id - update staff
router.patch('/staff/:id', authenticate, requireAdmin, (req, res) => {
  const { name, email, password, role, pin, event_id, active } = req.body;
  const staff = db.prepare('SELECT * FROM staff WHERE id = ?').get(req.params.id);
  if (!staff) return res.status(404).json({ error: 'Staff not found' });

  const updates = {
    name: name || staff.name,
    email: email ? email.toLowerCase() : staff.email,
    role: role || staff.role,
    pin: pin || staff.pin,
    event_id: event_id !== undefined ? event_id : staff.event_id,
    active: active !== undefined ? (active ? 1 : 0) : staff.active,
    password_hash: password ? bcrypt.hashSync(password, 10) : staff.password_hash,
  };

  db.prepare(
    'UPDATE staff SET name=?, email=?, role=?, pin=?, event_id=?, active=?, password_hash=? WHERE id=?'
  ).run(updates.name, updates.email, updates.role, updates.pin, updates.event_id, updates.active, updates.password_hash, req.params.id);

  res.json({ ...updates, id: req.params.id });
});

// DELETE /api/auth/staff/:id
router.delete('/staff/:id', authenticate, requireAdmin, (req, res) => {
  db.prepare('UPDATE staff SET active = 0 WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
