import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { env } from './env.js';

const dbDir = path.dirname(env.DB_PATH);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

export const db = new DatabaseSync(env.DB_PATH);
try {
  db.exec('PRAGMA busy_timeout = 5000;');
} catch (e) {
  // ignore
}

export function initializeDatabase() {
  try {
    db.exec('PRAGMA busy_timeout = 5000;');
    db.exec('PRAGMA foreign_keys = ON;');
    db.exec('PRAGMA journal_mode = WAL;');
  } catch (e) {
    console.warn('[Database] Pragmas warning:', e.message);
  }

  // Users table
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      phone TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Movies table
  db.exec(`
    CREATE TABLE IF NOT EXISTS movies (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      overview TEXT,
      poster_path TEXT NOT NULL,
      backdrop_path TEXT NOT NULL,
      release_date TEXT,
      runtime INTEGER DEFAULT 120,
      vote_average REAL DEFAULT 7.5,
      vote_count INTEGER DEFAULT 1000,
      genres TEXT NOT NULL DEFAULT 'Action, Drama',
      languages TEXT NOT NULL DEFAULT 'Hindi, English',
      is_premiere INTEGER DEFAULT 0,
      is_recommended INTEGER DEFAULT 1,
      is_upcoming INTEGER DEFAULT 0,
      rent_price INTEGER DEFAULT 149,
      buy_price INTEGER DEFAULT 599,
      trailer_url TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Cast members
  db.exec(`
    CREATE TABLE IF NOT EXISTS cast_members (
      id TEXT PRIMARY KEY,
      movie_id TEXT NOT NULL,
      original_name TEXT NOT NULL,
      character TEXT NOT NULL,
      profile_path TEXT,
      order_index INTEGER DEFAULT 0,
      FOREIGN KEY (movie_id) REFERENCES movies (id) ON DELETE CASCADE
    );
  `);

  // Theaters
  db.exec(`
    CREATE TABLE IF NOT EXISTS theaters (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      city TEXT NOT NULL,
      address TEXT NOT NULL,
      screens_count INTEGER DEFAULT 3
    );
  `);

  // Screens
  db.exec(`
    CREATE TABLE IF NOT EXISTS screens (
      id TEXT PRIMARY KEY,
      theater_id TEXT NOT NULL,
      name TEXT NOT NULL,
      total_seats INTEGER DEFAULT 72,
      rows_count INTEGER DEFAULT 6,
      cols_count INTEGER DEFAULT 12,
      FOREIGN KEY (theater_id) REFERENCES theaters (id) ON DELETE CASCADE
    );
  `);

  // Shows
  db.exec(`
    CREATE TABLE IF NOT EXISTS shows (
      id TEXT PRIMARY KEY,
      movie_id TEXT NOT NULL,
      theater_id TEXT NOT NULL,
      screen_id TEXT NOT NULL,
      show_date TEXT NOT NULL,
      show_time TEXT NOT NULL,
      start_time TEXT,
      end_time TEXT,
      format TEXT NOT NULL DEFAULT '2D',
      price_vip INTEGER DEFAULT 450,
      price_premium INTEGER DEFAULT 280,
      price_classic INTEGER DEFAULT 190,
      ticket_price INTEGER DEFAULT 190,
      total_seats INTEGER DEFAULT 72,
      available_seats INTEGER DEFAULT 72,
      status TEXT NOT NULL DEFAULT 'SCHEDULED',
      is_auto_generated INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (movie_id) REFERENCES movies (id) ON DELETE CASCADE,
      FOREIGN KEY (theater_id) REFERENCES theaters (id) ON DELETE CASCADE,
      FOREIGN KEY (screen_id) REFERENCES screens (id) ON DELETE CASCADE
    );
  `);

  // Migrate existing shows table if columns are missing
  const showColumns = db.prepare('PRAGMA table_info(shows)').all().map(c => c.name);
  const migrations = [
    { name: 'start_time', sql: 'ALTER TABLE shows ADD COLUMN start_time TEXT' },
    { name: 'end_time', sql: 'ALTER TABLE shows ADD COLUMN end_time TEXT' },
    { name: 'ticket_price', sql: 'ALTER TABLE shows ADD COLUMN ticket_price INTEGER DEFAULT 190' },
    { name: 'total_seats', sql: 'ALTER TABLE shows ADD COLUMN total_seats INTEGER DEFAULT 72' },
    { name: 'available_seats', sql: 'ALTER TABLE shows ADD COLUMN available_seats INTEGER DEFAULT 72' },
    { name: 'status', sql: "ALTER TABLE shows ADD COLUMN status TEXT NOT NULL DEFAULT 'SCHEDULED'" },
    { name: 'is_auto_generated', sql: 'ALTER TABLE shows ADD COLUMN is_auto_generated INTEGER DEFAULT 0' },
    { name: 'created_at', sql: 'ALTER TABLE shows ADD COLUMN created_at DATETIME' },
  ];
  for (const col of migrations) {
    if (!showColumns.includes(col.name)) {
      db.exec(col.sql);
    }
  }
  backfillShowsMetadata();

  // Bookings
  db.exec(`
    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      booking_reference TEXT UNIQUE NOT NULL,
      user_id TEXT,
      show_id TEXT NOT NULL,
      seat_numbers TEXT NOT NULL,
      total_amount REAL NOT NULL,
      convenience_fee REAL NOT NULL DEFAULT 42.50,
      payment_status TEXT NOT NULL DEFAULT 'PAID',
      booking_status TEXT NOT NULL DEFAULT 'CONFIRMED',
      qr_code TEXT,
      user_email TEXT NOT NULL,
      user_phone TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (show_id) REFERENCES shows (id) ON DELETE CASCADE
    );
  `);

  // Entertainment Events (Plays, Comedy, Music, Workshops)
  db.exec(`
    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT,
      image_url TEXT NOT NULL,
      event_date TEXT NOT NULL,
      venue TEXT NOT NULL,
      city TEXT NOT NULL,
      price INTEGER DEFAULT 499,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Reviews
  db.exec(`
    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      movie_id TEXT NOT NULL,
      user_name TEXT NOT NULL,
      rating REAL NOT NULL,
      comment TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (movie_id) REFERENCES movies (id) ON DELETE CASCADE
    );
  `);

  // Seat Locks (temporary holds with expiration)
  db.exec(`
    CREATE TABLE IF NOT EXISTS seat_locks (
      id TEXT PRIMARY KEY,
      show_id TEXT NOT NULL,
      seat_code TEXT NOT NULL,
      locked_by TEXT,
      expires_at DATETIME NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (show_id) REFERENCES shows (id) ON DELETE CASCADE
    );
  `);

  // Seat Blocks (admin manual blocks with reasons)
  db.exec(`
    CREATE TABLE IF NOT EXISTS seat_blocks (
      id TEXT PRIMARY KEY,
      show_id TEXT NOT NULL,
      seat_code TEXT NOT NULL,
      reason TEXT NOT NULL DEFAULT 'Administrative Hold',
      blocked_by TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (show_id) REFERENCES shows (id) ON DELETE CASCADE
    );
  `);

  // Payments (lifecycle tracking: PENDING, SUCCESS, FAILED, REFUNDED)
  db.exec(`
    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      booking_id TEXT NOT NULL,
      amount REAL NOT NULL,
      currency TEXT DEFAULT 'INR',
      payment_method TEXT NOT NULL DEFAULT 'UPI',
      transaction_reference TEXT UNIQUE,
      status TEXT NOT NULL DEFAULT 'SUCCESS',
      refund_amount REAL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (booking_id) REFERENCES bookings (id) ON DELETE CASCADE
    );
  `);

  // Admin Audit Logs
  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_audit_logs (
      id TEXT PRIMARY KEY,
      admin_id TEXT NOT NULL,
      admin_email TEXT NOT NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT,
      details TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Create Indexes for high-performance lookups
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_movies_premiere ON movies(is_premiere);
    CREATE INDEX IF NOT EXISTS idx_shows_lookup ON shows(movie_id, show_date);
    CREATE INDEX IF NOT EXISTS idx_shows_date_status ON shows(show_date, status);
    CREATE INDEX IF NOT EXISTS idx_shows_screen_date ON shows(screen_id, show_date);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_shows_unique_slot ON shows(screen_id, show_date, start_time);
    CREATE INDEX IF NOT EXISTS idx_theaters_city ON theaters(city);
    CREATE INDEX IF NOT EXISTS idx_bookings_show ON bookings(show_id);
    CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_id);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_seat_locks_unique ON seat_locks(show_id, seat_code);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_seat_blocks_unique ON seat_blocks(show_id, seat_code);
    CREATE INDEX IF NOT EXISTS idx_payments_booking ON payments(booking_id);
    CREATE INDEX IF NOT EXISTS idx_admin_logs_date ON admin_audit_logs(created_at);
  `);

  console.log('[Database] SQLite schema verified and ready.');
}

function parseTime12ToMinutes(timeStr) {
  if (!timeStr) return 0;
  const clean = String(timeStr).trim();
  const match = clean.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!match) return 0;
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const period = match[3] ? match[3].toUpperCase() : null;
  if (period === 'PM' && hours < 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

function formatMinutes24(totalMinutes) {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${h < 10 ? '0' : ''}${h}:${m < 10 ? '0' : ''}${m}`;
}

/**
 * Backfill start_time, end_time, ticket_price, total_seats, available_seats, status, created_at
 * for any existing rows in shows that were created before the schema extension.
 */
function backfillShowsMetadata() {
  const rows = db.prepare(`
    SELECT s.id, s.show_time, s.start_time, s.end_time, s.price_classic, s.ticket_price,
           s.total_seats as show_total_seats, s.available_seats, s.status, s.created_at,
           COALESCE(m.runtime, 120) as runtime,
           COALESCE(sc.total_seats, 72) as screen_total_seats
    FROM shows s
    LEFT JOIN movies m ON s.movie_id = m.id
    LEFT JOIN screens sc ON s.screen_id = sc.id
    WHERE s.start_time IS NULL OR s.end_time IS NULL OR s.available_seats IS NULL OR s.created_at IS NULL
  `).all();

  if (rows.length === 0) return;

  const updateStmt = db.prepare(`
    UPDATE shows
    SET start_time = ?,
        end_time = ?,
        ticket_price = ?,
        total_seats = ?,
        available_seats = ?,
        status = COALESCE(status, 'SCHEDULED'),
        created_at = COALESCE(created_at, CURRENT_TIMESTAMP)
    WHERE id = ?
  `);

  const bookingStmt = db.prepare(`
    SELECT seat_numbers FROM bookings WHERE show_id = ? AND booking_status != 'CANCELLED'
  `);

  const intermission = env.SCHEDULER?.INTERMISSION_MINUTES ?? 15;

  for (const row of rows) {
    const startMin = parseTime12ToMinutes(row.show_time);
    const runtime = row.runtime > 0 ? row.runtime : (env.SCHEDULER?.DEFAULT_DURATION ?? 120);
    const endMin = startMin + runtime + intermission;
    const startTime24 = row.start_time || formatMinutes24(startMin);
    const endTime24 = row.end_time || formatMinutes24(endMin);
    const totalSeats = row.show_total_seats || row.screen_total_seats || 72;

    let bookedCount = 0;
    const bookings = bookingStmt.all(row.id);
    for (const b of bookings) {
      try {
        const arr = JSON.parse(b.seat_numbers);
        if (Array.isArray(arr)) bookedCount += arr.length;
      } catch {
        // ignore malformed
      }
    }
    const availableSeats = Math.max(0, totalSeats - bookedCount);
    const ticketPrice = row.ticket_price || row.price_classic || 190;

    updateStmt.run(startTime24, endTime24, ticketPrice, totalSeats, availableSeats, row.id);
  }
}

/**
 * Execute a synchronous callback inside a SQLite IMMEDIATE transaction
 * to serialize concurrent writes (bookings, schedule generation).
 */
export function withTransaction(fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore rollback error if already aborted
    }
    throw err;
  }
}
