import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.join(process.cwd(), 'localfix.db');
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS bookings (
    id TEXT PRIMARY KEY,
    query TEXT NOT NULL,
    diagnosis_json TEXT NOT NULL,
    technician_id TEXT,
    escrow_status TEXT NOT NULL DEFAULT 'NONE',
    quoted_amount_inr INTEGER NOT NULL DEFAULT 0,
    job_otp TEXT,
    payment_id TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    booking_id TEXT NOT NULL,
    sender TEXT NOT NULL,
    text TEXT NOT NULL,
    image_url TEXT,
    quote_json TEXT,
    timestamp TEXT NOT NULL,
    FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS idempotency_keys (
    key TEXT PRIMARY KEY,
    payment_id TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS reviews (
    id TEXT PRIMARY KEY,
    booking_id TEXT NOT NULL,
    technician_id TEXT NOT NULL,
    rating INTEGER NOT NULL,
    comment TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS manual_chunks (
    id TEXT PRIMARY KEY,
    brand TEXT NOT NULL,
    model TEXT NOT NULL,
    category TEXT NOT NULL,
    section TEXT NOT NULL,
    error_code TEXT,
    content TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS technicians (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    avatar TEXT NOT NULL,
    skills_json TEXT NOT NULL,
    rating REAL NOT NULL DEFAULT 5.0,
    review_count INTEGER NOT NULL DEFAULT 0,
    lat REAL NOT NULL,
    lng REAL NOT NULL,
    area TEXT NOT NULL,
    available INTEGER NOT NULL DEFAULT 1,
    visit_fee_inr INTEGER NOT NULL DEFAULT 249,
    verified INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
  );
`);

try {
  db.exec(`ALTER TABLE messages ADD COLUMN image_url TEXT;`);
} catch {
  // Column already exists
}

export default db;
