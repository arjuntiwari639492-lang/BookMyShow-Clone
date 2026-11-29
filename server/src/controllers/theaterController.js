import { db } from '../config/db.js';

export async function getCities(req, res, next) {
  try {
    const rows = db.prepare('SELECT DISTINCT city FROM theaters ORDER BY city ASC').all();
    const cities = rows.map(r => r.city);
    res.json({
      success: true,
      cities,
    });
  } catch (err) {
    next(err);
  }
}

export async function getTheaters(req, res, next) {
  try {
    const { city } = req.query;
    let query = 'SELECT * FROM theaters';
    const params = [];

    if (city) {
      query += ' WHERE city = ?';
      params.push(city);
    }

    query += ' ORDER BY name ASC';
    const theaters = db.prepare(query).all(...params);

    res.json({
      success: true,
      count: theaters.length,
      theaters,
    });
  } catch (err) {
    next(err);
  }
}

export async function getMovieShowtimes(req, res, next) {
  try {
    const { movieId } = req.params;
    const { city = 'Mumbai', date } = req.query;

    const targetDate = date || new Date().toISOString().split('T')[0];

    // Find movie
    const movie = db.prepare('SELECT id, title, poster_path, backdrop_path, runtime, genres FROM movies WHERE id = ?').get(movieId);
    if (!movie) {
      return res.status(404).json({
        success: false,
        message: 'Movie not found.',
      });
    }

    // Find theaters in city with active shows for this movie and date
    const theaters = db.prepare(`
      SELECT DISTINCT t.id, t.name, t.city, t.address
      FROM theaters t
      JOIN shows s ON s.theater_id = t.id
      WHERE s.movie_id = ? AND t.city = ? AND s.show_date = ? AND COALESCE(s.status, 'SCHEDULED') = 'SCHEDULED'
      ORDER BY t.name ASC
    `).all(movieId, city, targetDate);

    // Only fall back to nearest upcoming date if no explicit date query parameter was passed
    let fallbackDate = targetDate;
    let theaterList = theaters;

    if (!date && theaterList.length === 0) {
      const anyShow = db.prepare(`
        SELECT s.show_date
        FROM shows s
        JOIN theaters t ON s.theater_id = t.id
        WHERE s.movie_id = ? AND t.city = ? AND s.show_date >= ? AND COALESCE(s.status, 'SCHEDULED') = 'SCHEDULED'
        ORDER BY s.show_date ASC
        LIMIT 1
      `).get(movieId, city, targetDate);

      if (anyShow) {
        fallbackDate = anyShow.show_date;
        theaterList = db.prepare(`
          SELECT DISTINCT t.id, t.name, t.city, t.address
          FROM theaters t
          JOIN shows s ON s.theater_id = t.id
          WHERE s.movie_id = ? AND t.city = ? AND s.show_date = ? AND COALESCE(s.status, 'SCHEDULED') = 'SCHEDULED'
          ORDER BY t.name ASC
        `).all(movieId, city, fallbackDate);
      }
    }

    // Attach shows to each theater
    const theatersWithShows = theaterList.map(t => {
      const shows = db.prepare(`
        SELECT s.id, s.show_date, s.show_time, s.start_time, s.end_time, s.format,
               s.price_vip, s.price_premium, s.price_classic,
               COALESCE(s.ticket_price, s.price_classic) as ticket_price,
               COALESCE(s.total_seats, sc.total_seats, 72) as total_seats,
               COALESCE(s.available_seats, sc.total_seats, 72) as available_seats,
               COALESCE(s.status, 'SCHEDULED') as status,
               sc.name as screen_name
        FROM shows s
        JOIN screens sc ON s.screen_id = sc.id
        WHERE s.theater_id = ? AND s.movie_id = ? AND s.show_date = ? AND COALESCE(s.status, 'SCHEDULED') = 'SCHEDULED'
        ORDER BY COALESCE(s.start_time, s.show_time) ASC
      `).all(t.id, movieId, fallbackDate);

      return {
        ...t,
        shows,
      };
    });

    res.json({
      success: true,
      movie,
      date: fallbackDate,
      city,
      theaters: theatersWithShows,
    });
  } catch (err) {
    next(err);
  }
}

export async function getShowDetailsAndSeats(req, res, next) {
  try {
    const { showId } = req.params;

    const show = db.prepare(`
      SELECT s.id as show_id, s.show_date, s.show_time, s.start_time, s.end_time, s.format,
             s.price_vip, s.price_premium, s.price_classic,
             COALESCE(s.ticket_price, s.price_classic) as ticket_price,
             COALESCE(s.status, 'SCHEDULED') as status,
             m.id as movie_id, m.title as movie_title, m.poster_path, m.backdrop_path, m.runtime,
             t.id as theater_id, t.name as theater_name, t.city as theater_city, t.address as theater_address,
             sc.id as screen_id, sc.name as screen_name, sc.total_seats, sc.rows_count, sc.cols_count
      FROM shows s
      JOIN movies m ON s.movie_id = m.id
      JOIN theaters t ON s.theater_id = t.id
      JOIN screens sc ON s.screen_id = sc.id
      WHERE s.id = ?
    `).get(showId);

    if (!show) {
      return res.status(404).json({
        success: false,
        message: 'Showtime not found.',
      });
    }

    // Purge expired locks first
    try {
      db.prepare('DELETE FROM seat_locks WHERE expires_at < CURRENT_TIMESTAMP').run();
    } catch (e) {
      // ignore
    }

    // Find all booked seats for this show
    const bookings = db.prepare(`
      SELECT seat_numbers
      FROM bookings
      WHERE show_id = ? AND booking_status != 'CANCELLED'
    `).all(showId);

    const bookedSeats = [];
    bookings.forEach(b => {
      try {
        const seats = JSON.parse(b.seat_numbers);
        if (Array.isArray(seats)) {
          bookedSeats.push(...seats);
        }
      } catch {
        // ignore malformed
      }
    });

    // Find locked seats
    const lockedRows = db.prepare(`
      SELECT seat_code, locked_by, expires_at
      FROM seat_locks
      WHERE show_id = ?
    `).all(showId);
    const lockedSeatsMap = new Map();
    lockedRows.forEach(r => lockedSeatsMap.set(r.seat_code, r));

    // Find blocked seats
    const blockedRows = db.prepare(`
      SELECT seat_code, reason
      FROM seat_blocks
      WHERE show_id = ?
    `).all(showId);
    const blockedSeatsMap = new Map();
    blockedRows.forEach(r => blockedSeatsMap.set(r.seat_code, r.reason));

    // Seat Layout Matrix generation
    // Front rows closest to screen: A, B (Classic); middle: C, D (Premium); back rows: E, F (VIP / Recliner)
    const rowLabels = ['A', 'B', 'C', 'D', 'E', 'F'];
    const rows = [];
    let availableSeatsCount = 0;

    rowLabels.forEach(rowLetter => {
      let tier = 'Classic';
      let price = show.price_classic;

      if (rowLetter === 'E' || rowLetter === 'F') {
        tier = 'VIP / Recliner';
        price = show.price_vip;
      } else if (rowLetter === 'C' || rowLetter === 'D') {
        tier = 'Platinum / Premium';
        price = show.price_premium;
      }

      const seats = [];
      for (let col = 1; col <= show.cols_count; col++) {
        const seatCode = `${rowLetter}${col}`;
        let status = 'AVAILABLE';
        let blockReason = null;
        let lockExpiresAt = null;

        if (bookedSeats.includes(seatCode)) {
          status = 'BOOKED';
        } else if (blockedSeatsMap.has(seatCode)) {
          status = 'BLOCKED';
          blockReason = blockedSeatsMap.get(seatCode);
        } else if (lockedSeatsMap.has(seatCode)) {
          status = 'LOCKED';
          lockExpiresAt = lockedSeatsMap.get(seatCode).expires_at;
        }

        const isBooked = status !== 'AVAILABLE';
        if (status === 'AVAILABLE') {
          availableSeatsCount++;
        }

        seats.push({
          seatNumber: col,
          seatCode,
          tier,
          price,
          status,
          isBooked,
          blockReason,
          lockExpiresAt,
        });
      }

      rows.push({
        row: rowLetter,
        tier,
        price,
        seats,
      });
    });

    res.json({
      success: true,
      show,
      seatLayout: {
        totalSeats: show.total_seats,
        bookedSeats,
        lockedSeats: Array.from(lockedSeatsMap.keys()),
        blockedSeats: Array.from(blockedSeatsMap.keys()),
        availableSeatsCount,
        bookedSeatsCount: bookedSeats.length,
        lockedSeatsCount: lockedSeatsMap.size,
        blockedSeatsCount: blockedSeatsMap.size,
        rows,
      },
    });
  } catch (err) {
    next(err);
  }
}
