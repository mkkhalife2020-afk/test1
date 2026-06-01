// routes/checkin.js
const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const db = require('../models/database');
const { authenticate } = require('../middleware/auth');

// POST /api/checkin - check in a guest by ID (from QR scan)
router.post('/', authenticate, (req, res) => {
  const { guest_id, companions = 0, notes = '', event_id } = req.body;

  if (!guest_id) return res.status(400).json({ error: 'guest_id required' });

  const guestId = guest_id.trim().toUpperCase();
  const guest = db.prepare('SELECT * FROM guests WHERE id = ?').get(guestId);

  if (!guest) {
    return res.status(404).json({
      success: false,
      status: 'not_found',
      message: `Guest ID "${guestId}" not found in the system`,
    });
  }

  // Verify event if provided
  if (event_id && guest.event_id !== event_id) {
    return res.status(400).json({
      success: false,
      status: 'wrong_event',
      message: 'Guest is not registered for this event',
    });
  }

  if (guest.checked_in) {
    const staffWho = guest.checked_in_by
      ? db.prepare('SELECT name FROM staff WHERE id = ?').get(guest.checked_in_by)?.name
      : 'Unknown';
    return res.status(200).json({
      success: false,
      status: 'already_checked_in',
      message: 'Guest already checked in',
      guest: {
        id: guest.id,
        name: guest.name,
        table_no: guest.table_no,
        notes: guest.notes,
        checked_in_at: guest.checked_in_at,
        checked_in_by: staffWho,
        companions: guest.companions,
      },
    });
  }

  // Perform check-in
  const companionCount = Math.max(0, parseInt(companions) || 0);
  const now = new Date().toISOString();

  db.prepare(
    'UPDATE guests SET checked_in = 1, checked_in_at = ?, checked_in_by = ?, companions = ? WHERE id = ?'
  ).run(now, req.user.id, companionCount, guest.id);

  const logId = uuidv4();
  db.prepare(
    'INSERT INTO checkin_log (id, guest_id, event_id, staff_id, staff_name, companions, notes) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(logId, guest.id, guest.event_id, req.user.id, req.user.name, companionCount, notes);

  const updatedGuest = db.prepare('SELECT * FROM guests WHERE id = ?').get(guest.id);
  res.json({
    success: true,
    status: 'checked_in',
    message: `${guest.name} checked in successfully`,
    guest: {
      id: updatedGuest.id,
      name: updatedGuest.name,
      email: updatedGuest.email,
      table_no: updatedGuest.table_no,
      notes: updatedGuest.notes,
      companions: companionCount,
      checked_in_at: now,
      checked_in_by: req.user.name,
    },
    total_persons: 1 + companionCount,
  });
});

// POST /api/checkin/undo - undo a check-in
router.post('/undo', authenticate, (req, res) => {
  const { guest_id } = req.body;
  if (!guest_id) return res.status(400).json({ error: 'guest_id required' });

  const guest = db.prepare('SELECT * FROM guests WHERE id = ?').get(guest_id.toUpperCase());
  if (!guest) return res.status(404).json({ error: 'Guest not found' });
  if (!guest.checked_in) return res.status(400).json({ error: 'Guest is not checked in' });

  db.prepare(
    'UPDATE guests SET checked_in = 0, checked_in_at = NULL, checked_in_by = NULL, companions = 0 WHERE id = ?'
  ).run(guest.id);

  db.prepare(
    'INSERT INTO checkin_log (id, guest_id, event_id, staff_id, staff_name, action, notes) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(uuidv4(), guest.id, guest.event_id, req.user.id, req.user.name, 'undo', 'Check-in undone');

  res.json({ success: true, message: 'Check-in undone' });
});

// GET /api/checkin/log?event_id=&limit=
router.get('/log', authenticate, (req, res) => {
  const { event_id, limit = 50 } = req.query;
  let sql = 'SELECT cl.*, g.name as guest_name, g.table_no, g.notes FROM checkin_log cl LEFT JOIN guests g ON cl.guest_id = g.id WHERE 1=1';
  const params = [];
  if (event_id) { sql += ' AND cl.event_id = ?'; params.push(event_id); }
  sql += ` ORDER BY cl.timestamp DESC LIMIT ${parseInt(limit)}`;
  res.json(db.prepare(sql).all(...params));
});

// GET /api/checkin/stats/:event_id
router.get('/stats/:event_id', authenticate, (req, res) => {
  const eid = req.params.event_id;
  const total = db.prepare('SELECT COUNT(*) as c FROM guests WHERE event_id = ?').get(eid).c;
  const checked = db.prepare('SELECT COUNT(*) as c FROM guests WHERE event_id = ? AND checked_in = 1').get(eid).c;
  const companions = db.prepare('SELECT SUM(companions) as s FROM guests WHERE event_id = ? AND checked_in = 1').get(eid).s || 0;
  const byStaff = db.prepare(`
    SELECT staff_name, COUNT(*) as count, SUM(companions) as companions
    FROM checkin_log WHERE event_id = ? AND action = 'checkin'
    GROUP BY staff_name ORDER BY count DESC
  `).all(eid);

  res.json({
    total,
    checked,
    pending: total - checked,
    percent: total ? Math.round(checked / total * 100) : 0,
    companions,
    totalAttendees: checked + companions,
    byStaff,
  });
});

// GET /api/checkin/lookup/:guest_id - look up guest without checking in
router.get('/lookup/:guest_id', authenticate, (req, res) => {
  const guest = db.prepare('SELECT * FROM guests WHERE id = ?').get(req.params.guest_id.toUpperCase());
  if (!guest) return res.status(404).json({ error: 'Guest not found', status: 'not_found' });

  const staffName = guest.checked_in_by
    ? db.prepare('SELECT name FROM staff WHERE id = ?').get(guest.checked_in_by)?.name
    : null;

  res.json({
    ...guest,
    checked_in_by_name: staffName,
    status: guest.checked_in ? 'checked_in' : 'pending',
  });
});

module.exports = router;
