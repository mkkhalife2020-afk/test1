// models/database.js
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_PATH = process.env.DB_PATH || './data/eventflow.db';
const dir = path.dirname(DB_PATH);
if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function initializeDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      date TEXT NOT NULL,
      time TEXT NOT NULL,
      venue TEXT NOT NULL,
      description TEXT DEFAULT '',
      email_template TEXT DEFAULT '',
      email_subject TEXT DEFAULT 'Your Invitation',
      banner_url TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS staff (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin','employee','security')),
      pin TEXT NOT NULL,
      event_id TEXT REFERENCES events(id),
      active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS guests (
      id TEXT PRIMARY KEY,
      event_id TEXT NOT NULL REFERENCES events(id),
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT DEFAULT '',
      table_no TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      custom_fields TEXT DEFAULT '{}',
      invitation_sent INTEGER DEFAULT 0,
      invitation_sent_at TEXT,
      checked_in INTEGER DEFAULT 0,
      checked_in_at TEXT,
      checked_in_by TEXT REFERENCES staff(id),
      companions INTEGER DEFAULT 0,
      qr_code TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS checkin_log (
      id TEXT PRIMARY KEY,
      guest_id TEXT NOT NULL REFERENCES guests(id),
      event_id TEXT NOT NULL REFERENCES events(id),
      staff_id TEXT REFERENCES staff(id),
      staff_name TEXT,
      companions INTEGER DEFAULT 0,
      action TEXT DEFAULT 'checkin',
      notes TEXT DEFAULT '',
      timestamp TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_guests_event ON guests(event_id);
    CREATE INDEX IF NOT EXISTS idx_guests_email ON guests(email);
    CREATE INDEX IF NOT EXISTS idx_checkin_event ON checkin_log(event_id);
    CREATE INDEX IF NOT EXISTS idx_checkin_guest ON checkin_log(guest_id);
  `);

  // Seed default admin if no staff exist
  const count = db.prepare('SELECT COUNT(*) as c FROM staff').get();
  if (count.c === 0) {
    const bcrypt = require('bcryptjs');
    const { v4: uuidv4 } = require('uuid');

    // Create default event
    const eventId = uuidv4();
    db.prepare(`INSERT INTO events (id, name, date, time, venue, description, email_template, email_subject) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(eventId, 'Annual Gala 2025', '2025-12-15', '19:00', 'Grand Ballroom, Ritz Carlton',
        'Our annual celebration of excellence and achievement.',
        `Dear {{name}},

You are cordially invited to {{eventName}}.

📅 Date: {{date}}
🕖 Time: {{time}}
📍 Venue: {{venue}}
🪑 Table: {{table}}
🆔 Guest ID: {{id}}

Please present the attached QR code at the entrance for check-in.

We look forward to welcoming you.

Best regards,
The Organizing Committee`,
        'Your Invitation to {{eventName}}'
      );

    // Create admin user
    const hash = bcrypt.hashSync('admin123', 10);
    db.prepare(`INSERT INTO staff (id, name, email, password_hash, role, pin, event_id) VALUES (?, ?, ?, ?, ?, ?, ?)`)
      .run(uuidv4(), 'Admin User', 'admin@eventflow.com', hash, 'admin', '1234', eventId);

    // Create security user
    const secHash = bcrypt.hashSync('security123', 10);
    db.prepare(`INSERT INTO staff (id, name, email, password_hash, role, pin, event_id) VALUES (?, ?, ?, ?, ?, ?, ?)`)
      .run(uuidv4(), 'Security Team A', 'security@eventflow.com', secHash, 'security', '5678', eventId);

    console.log('✅ Default admin seeded: admin@eventflow.com / admin123');
    console.log('✅ Default security: security@eventflow.com / security123');
  }
}

initializeDatabase();
module.exports = db;
