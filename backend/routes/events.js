// routes/events.js
const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const db = require('../models/database');
const { authenticate, requireAdmin } = require('../middleware/auth');

// GET /api/events
router.get('/', authenticate, (req, res) => {
  const events = db.prepare('SELECT * FROM events ORDER BY created_at DESC').all();
  const withStats = events.map(e => {
    const total = db.prepare('SELECT COUNT(*) as c FROM guests WHERE event_id = ?').get(e.id).c;
    const checked = db.prepare('SELECT COUNT(*) as c FROM guests WHERE event_id = ? AND checked_in = 1').get(e.id).c;
    const invited = db.prepare('SELECT COUNT(*) as c FROM guests WHERE event_id = ? AND invitation_sent = 1').get(e.id).c;
    return { ...e, stats: { total, checked, pending: total - checked, invited } };
  });
  res.json(withStats);
});

// GET /api/events/:id
router.get('/:id', authenticate, (req, res) => {
  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id);
  if (!event) return res.status(404).json({ error: 'Event not found' });
  const total = db.prepare('SELECT COUNT(*) as c FROM guests WHERE event_id = ?').get(event.id).c;
  const checked = db.prepare('SELECT COUNT(*) as c FROM guests WHERE event_id = ? AND checked_in = 1').get(event.id).c;
  const invited = db.prepare('SELECT COUNT(*) as c FROM guests WHERE event_id = ? AND invitation_sent = 1').get(event.id).c;
  const companions = db.prepare('SELECT SUM(companions) as s FROM guests WHERE event_id = ? AND checked_in = 1').get(event.id).s || 0;
  res.json({ ...event, stats: { total, checked, pending: total - checked, invited, totalAttendees: checked + companions } });
});

// POST /api/events
router.post('/', authenticate, requireAdmin, (req, res) => {
  const { name, date, time, venue, description, email_template, email_subject } = req.body;
  if (!name || !date || !time || !venue)
    return res.status(400).json({ error: 'name, date, time, venue required' });

  const id = uuidv4();
  const defaultTemplate = `Dear {{name}},

You are cordially invited to {{eventName}}.

📅 Date: {{date}}
🕖 Time: {{time}}
📍 Venue: {{venue}}
🪑 Table: {{table}}
🆔 Guest ID: {{id}}

Please present the attached QR code at the entrance for check-in.

We look forward to welcoming you.

Best regards,
The Organizing Committee`;

  db.prepare(
    'INSERT INTO events (id, name, date, time, venue, description, email_template, email_subject) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(id, name, date, time, venue, description || '', email_template || defaultTemplate, email_subject || 'Your Invitation to {{eventName}}');

  res.status(201).json(db.prepare('SELECT * FROM events WHERE id = ?').get(id));
});

// PUT /api/events/:id
router.put('/:id', authenticate, requireAdmin, (req, res) => {
  const { name, date, time, venue, description, email_template, email_subject, banner_url } = req.body;
  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id);
  if (!event) return res.status(404).json({ error: 'Event not found' });

  db.prepare(
    'UPDATE events SET name=?, date=?, time=?, venue=?, description=?, email_template=?, email_subject=?, banner_url=?, updated_at=datetime("now") WHERE id=?'
  ).run(
    name || event.name, date || event.date, time || event.time, venue || event.venue,
    description !== undefined ? description : event.description,
    email_template !== undefined ? email_template : event.email_template,
    email_subject !== undefined ? email_subject : event.email_subject,
    banner_url !== undefined ? banner_url : event.banner_url,
    req.params.id
  );

  res.json(db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id));
});

// DELETE /api/events/:id
router.delete('/:id', authenticate, requireAdmin, (req, res) => {
  const event = db.prepare('SELECT id FROM events WHERE id = ?').get(req.params.id);
  if (!event) return res.status(404).json({ error: 'Event not found' });
  db.prepare('DELETE FROM checkin_log WHERE event_id = ?').run(req.params.id);
  db.prepare('DELETE FROM guests WHERE event_id = ?').run(req.params.id);
  db.prepare('DELETE FROM events WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// GET /api/events/:id/export - export check-in report
router.get('/:id/export', authenticate, (req, res) => {
  const XLSX = require('xlsx');
  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id);
  if (!event) return res.status(404).json({ error: 'Event not found' });

  const guests = db.prepare('SELECT * FROM guests WHERE event_id = ?').all(req.params.id);
  const log = db.prepare('SELECT * FROM checkin_log WHERE event_id = ? ORDER BY timestamp DESC').all(req.params.id);

  const guestSheet = XLSX.utils.json_to_sheet(guests.map(g => ({
    'Guest ID': g.id,
    'Name': g.name,
    'Email': g.email,
    'Phone': g.phone,
    'Table': g.table_no,
    'Notes': g.notes,
    'Invitation Sent': g.invitation_sent ? 'Yes' : 'No',
    'Checked In': g.checked_in ? 'Yes' : 'No',
    'Checked In At': g.checked_in_at || '',
    'Companions': g.companions,
    'Total Persons': g.checked_in ? 1 + g.companions : 0,
  })));

  const logSheet = XLSX.utils.json_to_sheet(log.map(l => ({
    'Timestamp': l.timestamp,
    'Guest ID': l.guest_id,
    'Staff': l.staff_name,
    'Companions': l.companions,
    'Action': l.action,
    'Notes': l.notes,
  })));

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, guestSheet, 'Guests');
  XLSX.utils.book_append_sheet(wb, logSheet, 'Check-in Log');

  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${event.name.replace(/\s+/g, '_')}_report.xlsx"`);
  res.send(buf);
});

module.exports = router;
