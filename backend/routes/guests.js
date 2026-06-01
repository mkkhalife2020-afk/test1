// routes/guests.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const XLSX = require('xlsx');
const { v4: uuidv4 } = require('uuid');
const QRCode = require('qrcode');
const path = require('path');
const fs = require('fs');
const db = require('../models/database');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { sendInvitation, sendBulkInvitations, generateQRBuffer } = require('../utils/email');

// Multer config for Excel uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: (parseInt(process.env.MAX_FILE_SIZE_MB) || 10) * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['.xlsx', '.xls', '.csv'];
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, allowed.includes(ext));
  },
});

// GET /api/guests?event_id=&search=&status=
router.get('/', authenticate, (req, res) => {
  const { event_id, search, status, page = 1, limit = 100 } = req.query;
  let sql = 'SELECT * FROM guests WHERE 1=1';
  const params = [];

  if (event_id) { sql += ' AND event_id = ?'; params.push(event_id); }
  if (search) {
    sql += ' AND (name LIKE ? OR email LIKE ? OR id LIKE ? OR table_no LIKE ?)';
    const s = `%${search}%`;
    params.push(s, s, s, s);
  }
  if (status === 'checked') { sql += ' AND checked_in = 1'; }
  if (status === 'pending') { sql += ' AND checked_in = 0'; }
  if (status === 'invited') { sql += ' AND invitation_sent = 1'; }

  sql += ' ORDER BY created_at DESC';
  const offset = (parseInt(page) - 1) * parseInt(limit);
  sql += ` LIMIT ${parseInt(limit)} OFFSET ${offset}`;

  const guests = db.prepare(sql).all(...params);
  const total = db.prepare(sql.replace('SELECT *', 'SELECT COUNT(*) as c').split('LIMIT')[0]).get(...params).c;

  res.json({ guests, total, page: parseInt(page), limit: parseInt(limit) });
});

// GET /api/guests/:id
router.get('/:id', authenticate, (req, res) => {
  const guest = db.prepare('SELECT * FROM guests WHERE id = ?').get(req.params.id);
  if (!guest) return res.status(404).json({ error: 'Guest not found' });
  res.json(guest);
});

// POST /api/guests - add single guest
router.post('/', authenticate, requireAdmin, async (req, res) => {
  const { event_id, name, email, phone, table_no, notes, custom_fields } = req.body;
  if (!event_id || !name || !email)
    return res.status(400).json({ error: 'event_id, name, email required' });

  const event = db.prepare('SELECT id FROM events WHERE id = ?').get(event_id);
  if (!event) return res.status(404).json({ error: 'Event not found' });

  const id = uuidv4().slice(0, 8).toUpperCase();
  const qrData = id;
  const qrBuffer = await generateQRBuffer(id);
  const qrBase64 = qrBuffer.toString('base64');

  db.prepare(
    'INSERT INTO guests (id, event_id, name, email, phone, table_no, notes, custom_fields, qr_code) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(id, event_id, name, email, phone || '', table_no || '', notes || '',
    JSON.stringify(custom_fields || {}), qrBase64);

  res.status(201).json(db.prepare('SELECT * FROM guests WHERE id = ?').get(id));
});

// PUT /api/guests/:id
router.put('/:id', authenticate, requireAdmin, (req, res) => {
  const { name, email, phone, table_no, notes, custom_fields } = req.body;
  const guest = db.prepare('SELECT * FROM guests WHERE id = ?').get(req.params.id);
  if (!guest) return res.status(404).json({ error: 'Guest not found' });

  db.prepare(
    'UPDATE guests SET name=?, email=?, phone=?, table_no=?, notes=?, custom_fields=? WHERE id=?'
  ).run(
    name || guest.name, email || guest.email, phone !== undefined ? phone : guest.phone,
    table_no !== undefined ? table_no : guest.table_no, notes !== undefined ? notes : guest.notes,
    custom_fields ? JSON.stringify(custom_fields) : guest.custom_fields,
    req.params.id
  );
  res.json(db.prepare('SELECT * FROM guests WHERE id = ?').get(req.params.id));
});

// DELETE /api/guests/:id
router.delete('/:id', authenticate, requireAdmin, (req, res) => {
  db.prepare('DELETE FROM checkin_log WHERE guest_id = ?').run(req.params.id);
  db.prepare('DELETE FROM guests WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// POST /api/guests/import - bulk import from Excel
router.post('/import', authenticate, requireAdmin, upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const { event_id } = req.body;
  if (!event_id) return res.status(400).json({ error: 'event_id required' });

  const event = db.prepare('SELECT id FROM events WHERE id = ?').get(event_id);
  if (!event) return res.status(404).json({ error: 'Event not found' });

  try {
    const wb = XLSX.read(req.file.buffer, { type: 'buffer' });
    const ws = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(ws);

    const importGuest = db.prepare(
      'INSERT INTO guests (id, event_id, name, email, phone, table_no, notes, custom_fields, qr_code) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );

    const importMany = db.transaction(async (rows) => {
      const results = { imported: 0, skipped: 0, errors: [] };
      for (const row of rows) {
        const name = row.Name || row.name || row.NAME || '';
        const email = row.Email || row.email || row.EMAIL || '';
        if (!name || !email) { results.skipped++; continue; }

        const existing = db.prepare('SELECT id FROM guests WHERE email = ? AND event_id = ?').get(email, event_id);
        if (existing) { results.skipped++; continue; }

        const id = uuidv4().slice(0, 8).toUpperCase();
        try {
          const qrBuffer = await generateQRBuffer(id);
          importGuest.run(id, event_id, name, email,
            row.Phone || row.phone || '',
            row.Table || row.table || row['Table No'] || '',
            row.Notes || row.notes || '',
            '{}', qrBuffer.toString('base64')
          );
          results.imported++;
        } catch (e) {
          results.errors.push({ row: name, error: e.message });
        }
      }
      return results;
    });

    const results = await importMany(rows);
    res.json(results);
  } catch (err) {
    res.status(400).json({ error: 'Failed to parse file: ' + err.message });
  }
});

// GET /api/guests/template/download - download Excel template
router.get('/template/download', authenticate, (req, res) => {
  const ws = XLSX.utils.json_to_sheet([
    { Name: 'John Doe', Email: 'john@example.com', Phone: '+1-555-0001', Table: 'A1', Notes: 'VIP' },
    { Name: 'Jane Smith', Email: 'jane@example.com', Phone: '+1-555-0002', Table: 'B2', Notes: '' },
  ]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Guests');
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="guests_import_template.xlsx"');
  res.send(buf);
});

// GET /api/guests/:id/qr - get QR code image
router.get('/:id/qr', authenticate, async (req, res) => {
  const guest = db.prepare('SELECT * FROM guests WHERE id = ?').get(req.params.id);
  if (!guest) return res.status(404).json({ error: 'Guest not found' });

  let qrBuffer;
  if (guest.qr_code) {
    qrBuffer = Buffer.from(guest.qr_code, 'base64');
  } else {
    qrBuffer = await generateQRBuffer(guest.id);
    db.prepare('UPDATE guests SET qr_code = ? WHERE id = ?').run(qrBuffer.toString('base64'), guest.id);
  }
  res.setHeader('Content-Type', 'image/png');
  res.send(qrBuffer);
});

// POST /api/guests/:id/send-invitation - send single invitation email
router.post('/:id/send-invitation', authenticate, requireAdmin, async (req, res) => {
  const guest = db.prepare('SELECT * FROM guests WHERE id = ?').get(req.params.id);
  if (!guest) return res.status(404).json({ error: 'Guest not found' });

  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(guest.event_id);
  if (!event) return res.status(404).json({ error: 'Event not found' });

  try {
    await sendInvitation(guest, event);
    db.prepare('UPDATE guests SET invitation_sent = 1, invitation_sent_at = datetime("now") WHERE id = ?').run(guest.id);
    res.json({ success: true, message: `Invitation sent to ${guest.email}` });
  } catch (err) {
    res.status(500).json({ error: 'Failed to send email: ' + err.message });
  }
});

// POST /api/guests/send-all-invitations - bulk send invitations
router.post('/send-all-invitations', authenticate, requireAdmin, async (req, res) => {
  const { event_id, only_unsent = true } = req.body;
  if (!event_id) return res.status(400).json({ error: 'event_id required' });

  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(event_id);
  if (!event) return res.status(404).json({ error: 'Event not found' });

  let query = 'SELECT * FROM guests WHERE event_id = ?';
  if (only_unsent) query += ' AND invitation_sent = 0';
  const guests = db.prepare(query).all(event_id);

  if (guests.length === 0)
    return res.json({ sent: 0, failed: 0, message: 'No guests to send to' });

  // Start async, respond immediately with job status
  res.json({ started: true, total: guests.length, message: `Sending to ${guests.length} guests...` });

  // Fire-and-forget bulk send
  sendBulkInvitations(guests, event, (done, total, results) => {
    if (results.sent > 0) {
      // Mark last sent guest as invited
      const lastSentGuest = guests[done - 1];
      if (lastSentGuest) {
        db.prepare('UPDATE guests SET invitation_sent = 1, invitation_sent_at = datetime("now") WHERE id = ?')
          .run(lastSentGuest.id);
      }
    }
  }).then(results => {
    console.log(`Bulk email complete: ${results.sent} sent, ${results.failed} failed`);
  }).catch(err => {
    console.error('Bulk email error:', err);
  });
});

// GET /api/guests/send-status/:event_id - get invitation send progress
router.get('/send-status/:event_id', authenticate, (req, res) => {
  const total = db.prepare('SELECT COUNT(*) as c FROM guests WHERE event_id = ?').get(req.params.event_id).c;
  const sent = db.prepare('SELECT COUNT(*) as c FROM guests WHERE event_id = ? AND invitation_sent = 1').get(req.params.event_id).c;
  res.json({ total, sent, pending: total - sent });
});

module.exports = router;
