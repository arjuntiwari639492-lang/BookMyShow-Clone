import { db } from '../config/db.js';
import {
  generateScheduleForRange,
  regenerateSchedule,
  formatMinutesTo24,
  formatMinutesTo12,
  getSchedulerConfig,
} from '../services/schedulerService.js';

// Helper: Convert time string ("10:15 AM", "01:30 PM", "14:30") to minutes from midnight
export function parseTimeToMinutes(timeStr) {
  if (!timeStr) return 0;
  const clean = timeStr.trim();
  const ampmMatch = clean.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (ampmMatch) {
    let hours = parseInt(ampmMatch[1], 10);
    const minutes = parseInt(ampmMatch[2], 10);
    const period = ampmMatch[3] ? ampmMatch[3].toUpperCase() : null;
    if (period === 'PM' && hours < 12) hours += 12;
    if (period === 'AM' && hours === 12) hours = 0;
    return hours * 60 + minutes;
  }
  const parts = clean.split(':');
  if (parts.length >= 2) {
    return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
  }
  return 0;
}

export function formatMinutesToTime(totalMinutes) {
  const normalized = totalMinutes % 1440;
  let hours = Math.floor(normalized / 60);
  const minutes = normalized % 60;
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  if (hours === 0) hours = 12;
  const mStr = minutes < 10 ? `0${minutes}` : `${minutes}`;
  const hStr = hours < 10 ? `0${hours}` : `${hours}`;
  return `${hStr}:${mStr} ${ampm}`;
}

function logAdminAction(adminId, action, entityType, entityId, details = {}) {
  try {
    const id = `log-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const adminUser = adminId ? db.prepare('SELECT email FROM users WHERE id = ?').get(adminId) : null;
    const adminEmail = adminUser?.email || 'admin@cinepass.com';
    db.prepare(`
      INSERT INTO admin_audit_logs (id, admin_id, admin_email, action, entity_type, entity_id, details)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, adminId || 'usr-admin-01', adminEmail, action, entityType, String(entityId || ''), JSON.stringify(details));
  } catch (err) {
    console.error('[Admin Log Error]', err);
  }
}

// ----------------------------------------------------------------------
// 1. DASHBOARD METRICS
// ----------------------------------------------------------------------
export async function getDashboardStats(req, res, next) {
  try {
    const totalMovies = db.prepare('SELECT COUNT(*) as count FROM movies').get().count;
    const totalTheaters = db.prepare('SELECT COUNT(*) as count FROM theaters').get().count;
    const totalScreens = db.prepare('SELECT COUNT(*) as count FROM screens').get().count;
    const totalShows = db.prepare('SELECT COUNT(*) as count FROM shows').get().count;
    const totalBookings = db.prepare('SELECT COUNT(*) as count FROM bookings').get().count;
    const confirmedBookings = db.prepare("SELECT COUNT(*) as count FROM bookings WHERE booking_status = 'CONFIRMED'").get().count;
    const cancelledBookings = db.prepare("SELECT COUNT(*) as count FROM bookings WHERE booking_status = 'CANCELLED'").get().count;

    const revenueResult = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as totalRevenue
      FROM payments
      WHERE status = 'SUCCESS'
    `).get();
    const totalRevenue = revenueResult ? revenueResult.totalRevenue : 0;

    // Last 10 Bookings
    const recentBookings = db.prepare(`
      SELECT b.id, b.booking_reference, b.show_id, b.seat_numbers, b.total_amount,
             b.payment_status, b.booking_status, b.user_email, b.created_at,
             m.title as movie_title, t.name as theater_name, s.show_date, s.show_time
      FROM bookings b
      LEFT JOIN shows s ON b.show_id = s.id
      LEFT JOIN movies m ON s.movie_id = m.id
      LEFT JOIN theaters t ON s.theater_id = t.id
      ORDER BY b.created_at DESC
      LIMIT 10
    `).all();

    // Upcoming Shows
    const upcomingShows = db.prepare(`
      SELECT s.id, s.show_date, s.show_time, s.format, s.price_classic,
             m.title as movie_title, m.poster_path,
             t.name as theater_name, sc.name as screen_name
      FROM shows s
      JOIN movies m ON s.movie_id = m.id
      JOIN theaters t ON s.theater_id = t.id
      JOIN screens sc ON s.screen_id = sc.id
      ORDER BY s.show_date ASC, s.show_time ASC
      LIMIT 10
    `).all();

    // 7-day Booking Trends
    const bookingTrends = db.prepare(`
      SELECT date(created_at) as booking_date,
             COUNT(*) as bookings_count,
             COALESCE(SUM(total_amount), 0) as daily_revenue
      FROM bookings
      WHERE booking_status != 'CANCELLED'
      GROUP BY date(created_at)
      ORDER BY date(created_at) DESC
      LIMIT 7
    `).all();

    // Top 5 Popular Movies by Booking Volume
    const popularMovies = db.prepare(`
      SELECT m.id, m.title, m.poster_path, COUNT(b.id) as booking_count,
             COALESCE(SUM(b.total_amount), 0) as gross_revenue
      FROM movies m
      JOIN shows s ON m.id = s.movie_id
      JOIN bookings b ON s.id = b.show_id AND b.booking_status != 'CANCELLED'
      GROUP BY m.id
      ORDER BY booking_count DESC
      LIMIT 5
    `).all();

    // Theater breakdown
    const theaterBreakdown = db.prepare(`
      SELECT t.id, t.name, t.city,
             COUNT(DISTINCT s.id) as shows_count,
             COUNT(DISTINCT b.id) as bookings_count
      FROM theaters t
      LEFT JOIN shows s ON t.id = s.theater_id
      LEFT JOIN bookings b ON s.id = b.show_id AND b.booking_status != 'CANCELLED'
      GROUP BY t.id
      ORDER BY bookings_count DESC
      LIMIT 6
    `).all();

    res.json({
      success: true,
      stats: {
        totalMovies,
        totalTheaters,
        totalScreens,
        totalShows,
        totalBookings,
        confirmedBookings,
        cancelledBookings,
        totalRevenue,
      },
      recentBookings,
      upcomingShows,
      bookingTrends,
      popularMovies,
      theaterBreakdown,
    });
  } catch (err) {
    next(err);
  }
}

// ----------------------------------------------------------------------
// 2. SHOWS MANAGEMENT & OVERLAP CONFLICT DETECTION
// ----------------------------------------------------------------------
export async function getShows(req, res, next) {
  try {
    const { movieId, theaterId, date, status, search } = req.query;
    let query = `
      SELECT s.id, s.movie_id, s.theater_id, s.screen_id, s.show_date, s.show_time,
             s.start_time, s.end_time, s.format, s.price_vip, s.price_premium, s.price_classic,
             COALESCE(s.ticket_price, s.price_classic) as ticket_price,
             COALESCE(s.total_seats, sc.total_seats, 72) as total_seats,
             COALESCE(s.available_seats, sc.total_seats, 72) as available_seats,
             COALESCE(s.status, 'SCHEDULED') as status,
             COALESCE(s.is_auto_generated, 0) as is_auto_generated,
             m.title as movie_title, m.runtime as movie_runtime, m.poster_path,
             t.name as theater_name, t.city as theater_city,
             sc.name as screen_name
      FROM shows s
      JOIN movies m ON s.movie_id = m.id
      JOIN theaters t ON s.theater_id = t.id
      JOIN screens sc ON s.screen_id = sc.id
      WHERE 1=1
    `;
    const params = [];

    if (movieId) {
      query += ' AND s.movie_id = ?';
      params.push(movieId);
    }
    if (theaterId) {
      query += ' AND s.theater_id = ?';
      params.push(theaterId);
    }
    if (date) {
      query += ' AND s.show_date = ?';
      params.push(date);
    }
    if (status) {
      query += " AND COALESCE(s.status, 'SCHEDULED') = ?";
      params.push(status.toUpperCase());
    }
    if (search) {
      query += ' AND (m.title LIKE ? OR t.name LIKE ? OR sc.name LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    query += ' ORDER BY s.show_date ASC, COALESCE(s.start_time, s.show_time) ASC';
    const shows = db.prepare(query).all(...params);

    // Compute booked seat counts for each show
    const enrichedShows = shows.map(s => {
      const bookedRows = db.prepare(`
        SELECT seat_numbers FROM bookings WHERE show_id = ? AND booking_status != 'CANCELLED'
      `).all(s.id);
      let bookedCount = 0;
      bookedRows.forEach(b => {
        try {
          const arr = JSON.parse(b.seat_numbers);
          if (Array.isArray(arr)) bookedCount += arr.length;
        } catch { }
      });
      return {
        ...s,
        booked_seats_count: bookedCount,
        available_seats_count: Math.max(0, s.total_seats - bookedCount),
      };
    });

    res.json({
      success: true,
      shows: enrichedShows,
      total: enrichedShows.length,
    });
  } catch (err) {
    next(err);
  }
}

// Check schedule overlap for a screen
function checkShowOverlap(screenId, showDate, startTimeStr, runtimeMinutes, excludeShowId = null) {
  const newStart = parseTimeToMinutes(startTimeStr);
  const runtime = (typeof runtimeMinutes === 'number' && runtimeMinutes > 0) ? runtimeMinutes : 120;
  const CLEANING_BUFFER = 20; // 20 minutes buffer between shows
  const newEnd = newStart + runtime + CLEANING_BUFFER;

  let query = `
    SELECT s.id, s.show_time, s.format, m.title as movie_title, COALESCE(m.runtime, 120) as runtime
    FROM shows s
    JOIN movies m ON s.movie_id = m.id
    WHERE s.screen_id = ? AND s.show_date = ?
  `;
  const params = [screenId, showDate];

  if (excludeShowId) {
    query += ' AND s.id != ?';
    params.push(excludeShowId);
  }

  const existingShows = db.prepare(query).all(...params);

  for (const existing of existingShows) {
    const exStart = parseTimeToMinutes(existing.show_time);
    const exRuntime = (existing.runtime > 0) ? existing.runtime : 120;
    const exEnd = exStart + exRuntime + CLEANING_BUFFER;

    // Overlap condition: (newStart < exEnd) && (newEnd > exStart)
    if (newStart < exEnd && newEnd > exStart) {
      return {
        conflict: true,
        conflictingShow: {
          id: existing.id,
          movieTitle: existing.movie_title,
          startTime: existing.show_time,
          formattedConflict: `${existing.movie_title} (${existing.show_time} - ${formatMinutesToTime(exEnd)})`,
        },
      };
    }
  }

  return { conflict: false };
}

export async function createShow(req, res, next) {
  try {
    const {
      movie_id,
      theater_id,
      screen_id,
      show_date,
      show_time,
      format = '2D',
      price_vip,
      price_premium,
      price_classic,
    } = req.body;

    if (!movie_id || !theater_id || !screen_id || !show_date || !show_time) {
      return res.status(400).json({
        success: false,
        message: 'movie_id, theater_id, screen_id, show_date, and show_time are required.',
      });
    }

    if (Number(price_classic) <= 0 || Number(price_premium) <= 0 || Number(price_vip) <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Show ticket prices must be greater than zero.',
      });
    }

    // Verify screen belongs to theater
    const screen = db.prepare('SELECT id, total_seats FROM screens WHERE id = ? AND theater_id = ?').get(screen_id, theater_id);
    if (!screen) {
      return res.status(400).json({
        success: false,
        message: 'The selected screen does not belong to the selected theater.',
      });
    }

    // Look up movie runtime
    const movie = db.prepare('SELECT id, title, runtime FROM movies WHERE id = ?').get(movie_id);
    if (!movie) {
      return res.status(404).json({
        success: false,
        message: 'Movie not found.',
      });
    }

    // Schedule overlap conflict check
    const cfg = getSchedulerConfig();
    const startMin = parseTimeToMinutes(show_time);
    const runtime = (movie.runtime && movie.runtime > 0) ? movie.runtime : cfg.defaultDurationMinutes;
    const endMin = startMin + runtime + cfg.intermissionMinutes;

    if (startMin < cfg.openMin || endMin > cfg.closeMin) {
      return res.status(400).json({
        success: false,
        message: `Show must run within cinema operating hours (${cfg.openingTime} - ${cfg.closingTime}). Calculated end time: ${formatMinutesTo24(endMin)}.`,
      });
    }

    const overlapCheck = checkShowOverlap(screen_id, show_date, show_time, runtime + cfg.intermissionMinutes);
    if (overlapCheck.conflict) {
      return res.status(409).json({
        success: false,
        message: `Scheduling Conflict: Screen is occupied by ${overlapCheck.conflictingShow.formattedConflict}. Please allow movie runtime (${runtime}m) + ${cfg.intermissionMinutes}m intermission + ${cfg.cleaningBufferMinutes}m cleaning buffer.`,
        conflict: overlapCheck.conflictingShow,
      });
    }

    const showId = `shw-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const startTime24 = formatMinutesTo24(startMin);
    const endTime24 = formatMinutesTo24(endMin);
    const displayTime = formatMinutesTo12(startMin);
    const totalSeats = screen.total_seats || 72;

    db.prepare(`
      INSERT INTO shows (
        id, movie_id, theater_id, screen_id, show_date, show_time,
        start_time, end_time, format, price_vip, price_premium, price_classic,
        ticket_price, total_seats, available_seats, status, is_auto_generated
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'SCHEDULED', 0)
    `).run(
      showId,
      movie_id,
      theater_id,
      screen_id,
      show_date,
      displayTime,
      startTime24,
      endTime24,
      format,
      Number(price_vip),
      Number(price_premium),
      Number(price_classic),
      Number(price_classic),
      totalSeats,
      totalSeats
    );

    logAdminAction(req.user?.id, 'CREATE_SHOW', 'SHOW', showId, {
      movieTitle: movie.title,
      show_date,
      show_time,
      screen_id,
    });

    res.status(201).json({
      success: true,
      message: 'Show scheduled successfully without conflicts!',
      showId,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateShow(req, res, next) {
  try {
    const { id } = req.params;
    const {
      movie_id,
      theater_id,
      screen_id,
      show_date,
      show_time,
      format = '2D',
      price_vip,
      price_premium,
      price_classic,
    } = req.body;

    const existingShow = db.prepare('SELECT * FROM shows WHERE id = ?').get(id);
    if (!existingShow) {
      return res.status(404).json({ success: false, message: 'Show not found.' });
    }

    const targetMovieId = movie_id || existingShow.movie_id;
    const targetTheaterId = theater_id || existingShow.theater_id;
    const targetScreenId = screen_id || existingShow.screen_id;
    const targetDate = show_date || existingShow.show_date;
    const targetTime = show_time || existingShow.show_time;

    const movie = db.prepare('SELECT id, title, runtime FROM movies WHERE id = ?').get(targetMovieId);
    if (!movie) {
      return res.status(404).json({ success: false, message: 'Movie not found.' });
    }

    // Schedule overlap conflict check excluding this show
    const cfg = getSchedulerConfig();
    const startMin = parseTimeToMinutes(targetTime);
    const runtime = (movie.runtime && movie.runtime > 0) ? movie.runtime : cfg.defaultDurationMinutes;
    const endMin = startMin + runtime + cfg.intermissionMinutes;

    if (startMin < cfg.openMin || endMin > cfg.closeMin) {
      return res.status(400).json({
        success: false,
        message: `Show must run within cinema operating hours (${cfg.openingTime} - ${cfg.closingTime}).`,
      });
    }

    const overlapCheck = checkShowOverlap(targetScreenId, targetDate, targetTime, runtime + cfg.intermissionMinutes, id);
    if (overlapCheck.conflict) {
      return res.status(409).json({
        success: false,
        message: `Scheduling Conflict: Screen is occupied by ${overlapCheck.conflictingShow.formattedConflict}.`,
        conflict: overlapCheck.conflictingShow,
      });
    }

    const nextClassic = Number(price_classic ?? existingShow.price_classic);
    db.prepare(`
      UPDATE shows
      SET movie_id = ?, theater_id = ?, screen_id = ?, show_date = ?, show_time = ?,
          start_time = ?, end_time = ?,
          format = ?, price_vip = ?, price_premium = ?, price_classic = ?, ticket_price = ?
      WHERE id = ?
    `).run(
      targetMovieId,
      targetTheaterId,
      targetScreenId,
      targetDate,
      formatMinutesTo12(startMin),
      formatMinutesTo24(startMin),
      formatMinutesTo24(endMin),
      format || existingShow.format,
      Number(price_vip ?? existingShow.price_vip),
      Number(price_premium ?? existingShow.price_premium),
      nextClassic,
      nextClassic,
      id
    );

    logAdminAction(req.user?.id, 'UPDATE_SHOW', 'SHOW', id, { targetDate, targetTime });

    res.json({
      success: true,
      message: 'Show updated successfully!',
    });
  } catch (err) {
    next(err);
  }
}

export async function cancelShow(req, res, next) {
  try {
    const { id } = req.params;
    const show = db.prepare('SELECT id, status FROM shows WHERE id = ?').get(id);
    if (!show) {
      return res.status(404).json({ success: false, message: 'Show not found.' });
    }
    if (show.status === 'CANCELLED') {
      return res.status(400).json({ success: false, message: 'Show is already cancelled.' });
    }

    db.prepare("UPDATE shows SET status = 'CANCELLED' WHERE id = ?").run(id);
    logAdminAction(req.user?.id, 'CANCEL_SHOW', 'SHOW', id);

    res.json({
      success: true,
      message: 'Show cancelled successfully.',
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/admin/shows/generate
 * Generate randomized constraint-based show schedule for a date or date range.
 */
export async function generateShowsSchedule(req, res, next) {
  try {
    const {
      startDate,
      date,
      days = 1,
      seed = null,
      allowAppend = false,
      openingTime,
      closingTime,
      intermissionMinutes,
      cleaningBufferMinutes,
    } = req.body || {};

    const result = generateScheduleForRange({
      startDate: startDate || date,
      days: Number(days) || 1,
      seed,
      allowAppend: Boolean(allowAppend),
      openingTime,
      closingTime,
      intermissionMinutes,
      cleaningBufferMinutes,
    });

    logAdminAction(req.user?.id, 'GENERATE_SCHEDULE', 'SHOW', result.startDate, {
      days: result.days,
      totalGenerated: result.totalGenerated,
      seed,
    });

    res.status(201).json({
      ...result,
      message: result.totalGenerated > 0
        ? `Generated ${result.totalGenerated} show(s) across ${result.days} day(s) starting ${result.startDate}.`
        : 'No new shows were generated (schedules may already exist for the selected dates).',
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ success: false, message: err.message });
    }
    next(err);
  }
}

/**
 * POST /api/admin/shows/regenerate
 * Regenerate eligible future schedules while preserving shows with confirmed bookings.
 */
export async function regenerateShowsSchedule(req, res, next) {
  try {
    const {
      startDate,
      date,
      days = 7,
      seed = null,
      openingTime,
      closingTime,
      intermissionMinutes,
      cleaningBufferMinutes,
    } = req.body || {};

    const result = regenerateSchedule({
      startDate: startDate || date,
      days: Number(days) || 7,
      seed,
      openingTime,
      closingTime,
      intermissionMinutes,
      cleaningBufferMinutes,
    });

    logAdminAction(req.user?.id, 'REGENERATE_SCHEDULE', 'SHOW', result.startDate, {
      days: result.days,
      preservedBookedShows: result.preservedBookedShows,
      removedUnbookedShows: result.removedUnbookedShows,
      totalGenerated: result.totalGenerated,
    });

    res.json({
      ...result,
      message: `Regenerated ${result.totalGenerated} show(s) across ${result.days} day(s). Preserved ${result.preservedBookedShows} booked show(s).`,
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ success: false, message: err.message });
    }
    next(err);
  }
}

export async function deleteShow(req, res, next) {
  try {
    const { id } = req.params;

    // Check if active bookings exist
    const activeBookings = db.prepare(`
      SELECT COUNT(*) as count FROM bookings WHERE show_id = ? AND booking_status != 'CANCELLED'
    `).get(id);

    if (activeBookings && activeBookings.count > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete show: There are ${activeBookings.count} active booking(s) for this showtime. Cancel bookings first.`,
      });
    }

    // Clean up locks and blocks
    db.prepare('DELETE FROM seat_locks WHERE show_id = ?').run(id);
    db.prepare('DELETE FROM seat_blocks WHERE show_id = ?').run(id);
    db.prepare('DELETE FROM shows WHERE id = ?').run(id);

    logAdminAction(req.user?.id, 'DELETE_SHOW', 'SHOW', id);

    res.json({
      success: true,
      message: 'Show deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
}

// ----------------------------------------------------------------------
// 3. THEATERS & SCREENS CRUD
// ----------------------------------------------------------------------
export async function getTheaters(req, res, next) {
  try {
    const theaters = db.prepare(`
      SELECT t.id, t.name, t.city, t.address, t.screens_count,
             COUNT(DISTINCT sc.id) as screen_count,
             COUNT(DISTINCT s.id) as show_count
      FROM theaters t
      LEFT JOIN screens sc ON t.id = sc.theater_id
      LEFT JOIN shows s ON t.id = s.theater_id
      GROUP BY t.id
      ORDER BY t.name ASC
    `).all();

    res.json({ success: true, theaters });
  } catch (err) {
    next(err);
  }
}

export async function createTheater(req, res, next) {
  try {
    const { name, city, address, screens_count = 2 } = req.body;
    if (!name || !city || !address) {
      return res.status(400).json({ success: false, message: 'Name, city, and address are required.' });
    }

    const id = `th-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;

    db.prepare(`
      INSERT INTO theaters (id, name, city, address, screens_count)
      VALUES (?, ?, ?, ?, ?)
    `).run(id, name.trim(), city.trim(), address.trim(), Number(screens_count));

    // Create 2 default screens for this new theater
    const sc1Id = `scr-${id}-1`;
    const sc2Id = `scr-${id}-2`;
    db.prepare(`
      INSERT INTO screens (id, theater_id, name, total_seats, rows_count, cols_count)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(sc1Id, id, 'Screen 1 (Dolby Atmos)', 72, 6, 12);
    db.prepare(`
      INSERT INTO screens (id, theater_id, name, total_seats, rows_count, cols_count)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(sc2Id, id, 'Screen 2 (IMAX Laser)', 72, 6, 12);

    logAdminAction(req.user?.id, 'CREATE_THEATER', 'THEATER', id, { name, city });

    res.status(201).json({ success: true, message: 'Theater and default screens created successfully!', theaterId: id });
  } catch (err) {
    next(err);
  }
}

export async function updateTheater(req, res, next) {
  try {
    const { id } = req.params;
    const { name, city, address, screens_count } = req.body;

    const existing = db.prepare('SELECT * FROM theaters WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Theater not found.' });
    }

    db.prepare(`
      UPDATE theaters
      SET name = ?, city = ?, address = ?, screens_count = ?
      WHERE id = ?
    `).run(
      name ? name.trim() : existing.name,
      city ? city.trim() : existing.city,
      address ? address.trim() : existing.address,
      screens_count !== undefined ? Number(screens_count) : existing.screens_count,
      id
    );

    logAdminAction(req.user?.id, 'UPDATE_THEATER', 'THEATER', id, { name, city });

    res.json({ success: true, message: 'Theater updated successfully!' });
  } catch (err) {
    next(err);
  }
}

export async function deleteTheater(req, res, next) {
  try {
    const { id } = req.params;
    const activeShows = db.prepare('SELECT COUNT(*) as count FROM shows WHERE theater_id = ?').get(id);
    if (activeShows && activeShows.count > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete theater: ${activeShows.count} show(s) are associated with this theater.`,
      });
    }

    db.prepare('DELETE FROM screens WHERE theater_id = ?').run(id);
    db.prepare('DELETE FROM theaters WHERE id = ?').run(id);

    logAdminAction(req.user?.id, 'DELETE_THEATER', 'THEATER', id);

    res.json({ success: true, message: 'Theater and associated screens deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

// Screens
export async function getTheaterScreens(req, res, next) {
  try {
    const { theaterId } = req.params;
    const screens = db.prepare(`
      SELECT sc.*, COUNT(s.id) as show_count
      FROM screens sc
      LEFT JOIN shows s ON sc.id = s.screen_id
      WHERE sc.theater_id = ?
      GROUP BY sc.id
      ORDER BY sc.name ASC
    `).all(theaterId);

    res.json({ success: true, screens });
  } catch (err) {
    next(err);
  }
}

export async function createScreen(req, res, next) {
  try {
    const { theaterId } = req.params;
    const { name, rows_count = 6, cols_count = 12 } = req.body;

    const screenName = name ? name.trim() : `Screen ${Date.now().toString().slice(-2)}`;
    const total_seats = Number(rows_count) * Number(cols_count);
    const id = `scr-${theaterId}-${Date.now().toString().slice(-4)}`;

    db.prepare(`
      INSERT INTO screens (id, theater_id, name, total_seats, rows_count, cols_count)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(id, theaterId, screenName, total_seats, Number(rows_count), Number(cols_count));

    logAdminAction(req.user?.id, 'CREATE_SCREEN', 'SCREEN', id, { theaterId, screenName, total_seats });

    res.status(201).json({ success: true, message: 'Screen added successfully!', screenId: id });
  } catch (err) {
    next(err);
  }
}

// ----------------------------------------------------------------------
// 4. SEATS MANAGEMENT (BLOCK, RELEASE, INSPECTION)
// ----------------------------------------------------------------------
export async function getShowSeatDetails(req, res, next) {
  try {
    const { showId } = req.params;

    // Purge expired locks first
    db.prepare('DELETE FROM seat_locks WHERE expires_at < CURRENT_TIMESTAMP').run();

    const show = db.prepare(`
      SELECT s.*, m.title as movie_title, t.name as theater_name, sc.name as screen_name, sc.rows_count, sc.cols_count
      FROM shows s
      JOIN movies m ON s.movie_id = m.id
      JOIN theaters t ON s.theater_id = t.id
      JOIN screens sc ON s.screen_id = sc.id
      WHERE s.id = ?
    `).get(showId);

    if (!show) {
      return res.status(404).json({ success: false, message: 'Show not found.' });
    }

    // Bookings
    const bookings = db.prepare(`
      SELECT b.id, b.booking_reference, b.seat_numbers, b.user_email, b.total_amount, b.booking_status
      FROM bookings b
      WHERE b.show_id = ? AND b.booking_status != 'CANCELLED'
    `).all(showId);

    const bookedMap = new Map();
    bookings.forEach(b => {
      try {
        const seats = JSON.parse(b.seat_numbers);
        if (Array.isArray(seats)) {
          seats.forEach(s => bookedMap.set(s, {
            bookingRef: b.booking_reference,
            userEmail: b.user_email,
            bookingId: b.id,
          }));
        }
      } catch { }
    });

    // Locked seats
    const locks = db.prepare('SELECT seat_code, locked_by, expires_at FROM seat_locks WHERE show_id = ?').all(showId);
    const lockedMap = new Map();
    locks.forEach(l => lockedMap.set(l.seat_code, l));

    // Blocked seats
    const blocks = db.prepare('SELECT seat_code, reason, blocked_by, created_at FROM seat_blocks WHERE show_id = ?').all(showId);
    const blockedMap = new Map();
    blocks.forEach(b => blockedMap.set(b.seat_code, b));

    // Generate complete seat map (A,B = Classic front; C,D = Premium middle; E,F = VIP / Recliner back)
    const rowLabels = ['A', 'B', 'C', 'D', 'E', 'F'];
    const seatMatrix = [];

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

      for (let col = 1; col <= show.cols_count; col++) {
        const seatCode = `${rowLetter}${col}`;
        let status = 'AVAILABLE';
        let occupant = null;

        if (bookedMap.has(seatCode)) {
          status = 'BOOKED';
          occupant = bookedMap.get(seatCode);
        } else if (blockedMap.has(seatCode)) {
          status = 'BLOCKED';
          occupant = blockedMap.get(seatCode);
        } else if (lockedMap.has(seatCode)) {
          status = 'LOCKED';
          occupant = lockedMap.get(seatCode);
        }

        seatMatrix.push({
          seatCode,
          row: rowLetter,
          col,
          tier,
          price,
          status,
          occupant,
        });
      }
    });

    res.json({
      success: true,
      show,
      stats: {
        totalSeats: show.rows_count * show.cols_count,
        bookedCount: bookedMap.size,
        lockedCount: lockedMap.size,
        blockedCount: blockedMap.size,
        availableCount: (show.rows_count * show.cols_count) - bookedMap.size - lockedMap.size - blockedMap.size,
      },
      seats: seatMatrix,
    });
  } catch (err) {
    next(err);
  }
}

export async function blockSeats(req, res, next) {
  try {
    const { showId } = req.params;
    const { seat_numbers, reason = 'Administrative reservation' } = req.body;

    if (!seat_numbers || !Array.isArray(seat_numbers) || seat_numbers.length === 0) {
      return res.status(400).json({ success: false, message: 'seat_numbers must be a non-empty array of seat codes.' });
    }

    // Verify seats are not already booked
    const existingBookings = db.prepare(`
      SELECT seat_numbers FROM bookings WHERE show_id = ? AND booking_status != 'CANCELLED'
    `).all(showId);

    const bookedSet = new Set();
    existingBookings.forEach(b => {
      try {
        const arr = JSON.parse(b.seat_numbers);
        if (Array.isArray(arr)) arr.forEach(s => bookedSet.add(s));
      } catch { }
    });

    const conflicts = seat_numbers.filter(s => bookedSet.has(s));
    if (conflicts.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot block already booked seats: ${conflicts.join(', ')}`,
      });
    }

    // Insert block records
    const insertBlock = db.prepare(`
      INSERT OR REPLACE INTO seat_blocks (id, show_id, seat_code, reason, blocked_by)
      VALUES (?, ?, ?, ?, ?)
    `);

    // Remove any user locks on these seats
    const removeLock = db.prepare('DELETE FROM seat_locks WHERE show_id = ? AND seat_code = ?');

    seat_numbers.forEach(seatCode => {
      const blockId = `blk-${showId}-${seatCode}`;
      insertBlock.run(blockId, showId, seatCode, reason, req.user?.id || 'admin');
      removeLock.run(showId, seatCode);
    });

    logAdminAction(req.user?.id, 'BLOCK_SEATS', 'SHOW', showId, { seat_numbers, reason });

    res.json({
      success: true,
      message: `Successfully blocked ${seat_numbers.length} seat(s).`,
      blockedSeats: seat_numbers,
    });
  } catch (err) {
    next(err);
  }
}

export async function releaseSeats(req, res, next) {
  try {
    const { showId } = req.params;
    const { seat_numbers } = req.body;

    if (!seat_numbers || !Array.isArray(seat_numbers) || seat_numbers.length === 0) {
      return res.status(400).json({ success: false, message: 'seat_numbers must be a non-empty array.' });
    }

    const deleteStmt = db.prepare('DELETE FROM seat_blocks WHERE show_id = ? AND seat_code = ?');
    seat_numbers.forEach(seatCode => {
      deleteStmt.run(showId, seatCode);
    });

    logAdminAction(req.user?.id, 'RELEASE_SEATS', 'SHOW', showId, { seat_numbers });

    res.json({
      success: true,
      message: `Released ${seat_numbers.length} seat(s) back to available inventory.`,
      releasedSeats: seat_numbers,
    });
  } catch (err) {
    next(err);
  }
}

// ----------------------------------------------------------------------
// 5. BOOKINGS & PAYMENTS MANAGEMENT
// ----------------------------------------------------------------------
export async function getBookings(req, res, next) {
  try {
    const { search, status, date, limit = 100 } = req.query;
    let query = `
      SELECT b.*,
             m.title as movie_title, m.poster_path,
             t.name as theater_name, t.city as theater_city,
             s.show_date, s.show_time, s.format,
             p.status as payment_record_status, p.payment_method
      FROM bookings b
      LEFT JOIN shows s ON b.show_id = s.id
      LEFT JOIN movies m ON s.movie_id = m.id
      LEFT JOIN theaters t ON s.theater_id = t.id
      LEFT JOIN payments p ON b.id = p.booking_id
      WHERE 1=1
    `;
    const params = [];

    if (status) {
      query += ' AND b.booking_status = ?';
      params.push(status);
    }
    if (date) {
      query += ' AND s.show_date = ?';
      params.push(date);
    }
    if (search) {
      query += ' AND (b.booking_reference LIKE ? OR b.user_email LIKE ? OR m.title LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    query += ' ORDER BY b.created_at DESC LIMIT ?';
    params.push(Number(limit));

    const bookings = db.prepare(query).all(...params);

    res.json({ success: true, bookings, total: bookings.length });
  } catch (err) {
    next(err);
  }
}

export async function getPayments(req, res, next) {
  try {
    const payments = db.prepare(`
      SELECT p.*, b.booking_reference, b.user_email, m.title as movie_title
      FROM payments p
      LEFT JOIN bookings b ON p.booking_id = b.id
      LEFT JOIN shows s ON b.show_id = s.id
      LEFT JOIN movies m ON s.movie_id = m.id
      ORDER BY p.created_at DESC
      LIMIT 100
    `).all();

    res.json({ success: true, payments });
  } catch (err) {
    next(err);
  }
}

export async function getAuditLogs(req, res, next) {
  try {
    const logs = db.prepare(`
      SELECT l.*, u.name as admin_name, u.email as admin_email
      FROM admin_audit_logs l
      LEFT JOIN users u ON l.admin_id = u.id
      ORDER BY l.created_at DESC
      LIMIT 100
    `).all();

    res.json({ success: true, logs });
  } catch (err) {
    next(err);
  }
}
