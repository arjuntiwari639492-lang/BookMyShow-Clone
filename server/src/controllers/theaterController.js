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

    // Find theaters in city with shows for this movie and date
    const theaters = db.prepare(`
      SELECT DISTINCT t.id, t.name, t.city, t.address
      FROM theaters t
      JOIN shows s ON s.theater_id = t.id
      WHERE s.movie_id = ? AND t.city = ? AND s.show_date = ?
      ORDER BY t.name ASC
    `).all(movieId, city, targetDate);

    // If no shows for exact date, check if shows exist for any date to give fallback
    let fallbackDate = targetDate;
    let theaterList = theaters;

    if (theaterList.length === 0) {
      const anyShow = db.prepare(`
        SELECT s.show_date
        FROM shows s
        JOIN theaters t ON s.theater_id = t.id
        WHERE s.movie_id = ? AND t.city = ?
        ORDER BY s.show_date ASC
        LIMIT 1
      `).get(movieId, city);

      if (anyShow) {
        fallbackDate = anyShow.show_date;
        theaterList = db.prepare(`
          SELECT DISTINCT t.id, t.name, t.city, t.address
          FROM theaters t
          JOIN shows s ON s.theater_id = t.id
          WHERE s.movie_id = ? AND t.city = ? AND s.show_date = ?
          ORDER BY t.name ASC
        `).all(movieId, city, fallbackDate);
      }
    }

    // Attach shows to each theater
    const theatersWithShows = theaterList.map(t => {
      const shows = db.prepare(`
        SELECT s.id, s.show_date, s.show_time, s.format, s.price_vip, s.price_premium, s.price_classic,
               sc.name as screen_name, sc.total_seats
        FROM shows s
        JOIN screens sc ON s.screen_id = sc.id
        WHERE s.theater_id = ? AND s.movie_id = ? AND s.show_date = ?
        ORDER BY s.show_time ASC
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
      SELECT s.id as show_id, s.show_date, s.show_time, s.format,
             s.price_vip, s.price_premium, s.price_classic,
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

    // Seat Layout Matrix generation
    // Rows: A, B (VIP), C, D (Premium), E, F (Classic)
    const rowLabels = ['A', 'B', 'C', 'D', 'E', 'F'];
    const rows = [];

    rowLabels.forEach(rowLetter => {
      let tier = 'Classic';
      let price = show.price_classic;

      if (rowLetter === 'A' || rowLetter === 'B') {
        tier = 'VIP / Recliner';
        price = show.price_vip;
      } else if (rowLetter === 'C' || rowLetter === 'D') {
        tier = 'Platinum / Premium';
        price = show.price_premium;
      }

      const seats = [];
      for (let col = 1; col <= show.cols_count; col++) {
        const seatCode = `${rowLetter}${col}`;
        const isBooked = bookedSeats.includes(seatCode);

        seats.push({
          seatNumber: col,
          seatCode,
          tier,
          price,
          isBooked,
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
        availableSeatsCount: show.total_seats - bookedSeats.length,
        rows,
      },
    });
  } catch (err) {
    next(err);
  }
}
