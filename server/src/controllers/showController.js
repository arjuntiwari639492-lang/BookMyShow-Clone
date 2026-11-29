import { db } from '../config/db.js';
import { getTodayDateString, isValidDateString } from '../services/schedulerService.js';

const BASE_SHOW_SELECT = `
  SELECT s.id, s.movie_id, s.theater_id, s.screen_id, s.show_date, s.show_time,
         s.start_time, s.end_time, s.format,
         s.price_vip, s.price_premium, s.price_classic,
         COALESCE(s.ticket_price, s.price_classic) as ticket_price,
         COALESCE(s.total_seats, sc.total_seats, 72) as total_seats,
         COALESCE(s.available_seats, sc.total_seats, 72) as available_seats,
         COALESCE(s.status, 'SCHEDULED') as status,
         COALESCE(s.is_auto_generated, 0) as is_auto_generated,
         s.created_at,
         m.title as movie_title, m.poster_path, m.backdrop_path, m.runtime as movie_runtime, m.genres,
         t.name as theater_name, t.city as theater_city, t.address as theater_address,
         sc.name as screen_name, sc.rows_count, sc.cols_count
  FROM shows s
  JOIN movies m ON s.movie_id = m.id
  JOIN theaters t ON s.theater_id = t.id
  JOIN screens sc ON s.screen_id = sc.id
`;

/**
 * GET /api/shows
 * Supports filters: movieId, date, screenId, theaterId, city, status
 */
export async function getAllShows(req, res, next) {
  try {
    const { movieId, date, screenId, theaterId, city, status } = req.query;

    let query = `${BASE_SHOW_SELECT} WHERE 1=1`;
    const params = [];

    if (movieId) {
      query += ' AND s.movie_id = ?';
      params.push(movieId);
    }
    if (date) {
      if (!isValidDateString(date)) {
        return res.status(400).json({ success: false, message: 'Invalid date format. Expected YYYY-MM-DD.' });
      }
      query += ' AND s.show_date = ?';
      params.push(date);
    }
    if (screenId) {
      query += ' AND s.screen_id = ?';
      params.push(screenId);
    }
    if (theaterId) {
      query += ' AND s.theater_id = ?';
      params.push(theaterId);
    }
    if (city) {
      query += ' AND LOWER(t.city) = LOWER(?)';
      params.push(city.trim());
    }
    if (status && status !== 'all') {
      query += ' AND s.status = ?';
      params.push(status.toUpperCase());
    } else if (!status) {
      query += " AND COALESCE(s.status, 'SCHEDULED') = 'SCHEDULED'";
    }

    query += ' ORDER BY s.show_date ASC, COALESCE(s.start_time, s.show_time) ASC';
    const shows = db.prepare(query).all(...params);

    res.json({
      success: true,
      count: shows.length,
      shows,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/shows/:id
 * Return complete information about a particular show.
 */
export async function getShowById(req, res, next) {
  try {
    const { id } = req.params;
    const show = db.prepare(`${BASE_SHOW_SELECT} WHERE s.id = ?`).get(id);

    if (!show) {
      return res.status(404).json({
        success: false,
        message: 'Show not found.',
      });
    }

    res.json({
      success: true,
      show,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/shows/movie/:movieId
 * Return all upcoming shows for a particular movie.
 */
export async function getUpcomingShowsByMovie(req, res, next) {
  try {
    const { movieId } = req.params;
    const { city, date } = req.query;

    const movie = db.prepare('SELECT id, title, runtime, poster_path, genres FROM movies WHERE id = ?').get(movieId);
    if (!movie) {
      return res.status(404).json({
        success: false,
        message: 'Movie not found.',
      });
    }

    const today = getTodayDateString();
    let query = `${BASE_SHOW_SELECT} WHERE s.movie_id = ? AND COALESCE(s.status, 'SCHEDULED') = 'SCHEDULED' AND s.show_date >= ?`;
    const params = [movieId, today];

    if (date) {
      if (!isValidDateString(date)) {
        return res.status(400).json({ success: false, message: 'Invalid date format. Expected YYYY-MM-DD.' });
      }
      query += ' AND s.show_date = ?';
      params.push(date);
    }

    if (city) {
      query += ' AND LOWER(t.city) = LOWER(?)';
      params.push(city.trim());
    }

    query += ' ORDER BY s.show_date ASC, COALESCE(s.start_time, s.show_time) ASC';
    const shows = db.prepare(query).all(...params);

    // Distinct upcoming dates available for this movie
    const availableDates = Array.from(new Set(shows.map(s => s.show_date)));

    res.json({
      success: true,
      movie,
      count: shows.length,
      availableDates,
      shows,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/shows/date/:date
 * Return all shows scheduled for a particular date.
 */
export async function getShowsByDate(req, res, next) {
  try {
    const { date } = req.params;
    const { city, movieId, screenId } = req.query;

    if (!isValidDateString(date)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid date format. Expected YYYY-MM-DD.',
      });
    }

    let query = `${BASE_SHOW_SELECT} WHERE s.show_date = ? AND COALESCE(s.status, 'SCHEDULED') = 'SCHEDULED'`;
    const params = [date];

    if (city) {
      query += ' AND LOWER(t.city) = LOWER(?)';
      params.push(city.trim());
    }
    if (movieId) {
      query += ' AND s.movie_id = ?';
      params.push(movieId);
    }
    if (screenId) {
      query += ' AND s.screen_id = ?';
      params.push(screenId);
    }

    query += ' ORDER BY COALESCE(s.start_time, s.show_time) ASC, t.name ASC';
    const shows = db.prepare(query).all(...params);

    res.json({
      success: true,
      date,
      count: shows.length,
      shows,
    });
  } catch (err) {
    next(err);
  }
}
