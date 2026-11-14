import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { env } from './env.js';

const dbDir = path.dirname(env.DB_PATH);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

export const db = new DatabaseSync(env.DB_PATH);

export function initializeDatabase() {
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');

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
      format TEXT NOT NULL DEFAULT '2D',
      price_vip INTEGER DEFAULT 450,
      price_premium INTEGER DEFAULT 280,
      price_classic INTEGER DEFAULT 190,
      FOREIGN KEY (movie_id) REFERENCES movies (id) ON DELETE CASCADE,
      FOREIGN KEY (theater_id) REFERENCES theaters (id) ON DELETE CASCADE,
      FOREIGN KEY (screen_id) REFERENCES screens (id) ON DELETE CASCADE
    );
  `);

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

  // Create Indexes for high-performance lookups
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_movies_premiere ON movies(is_premiere);
    CREATE INDEX IF NOT EXISTS idx_shows_lookup ON shows(movie_id, show_date);
    CREATE INDEX IF NOT EXISTS idx_theaters_city ON theaters(city);
    CREATE INDEX IF NOT EXISTS idx_bookings_show ON bookings(show_id);
    CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_id);
  `);

  console.log('[Database] SQLite schema verified and ready.');
}
