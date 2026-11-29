import { db, withTransaction } from '../config/db.js';
import { env } from '../config/env.js';
import { parseTimeToMinutes, getTodayDateString, getDateRange } from '../services/schedulerService.js';

/**
 * Validate whether a show is currently open for booking:
 * - Not CANCELLED
 * - Within valid booking window [today, today + MAX_ADVANCE_DAYS]
 * - Has not already started
 */
function validateShowBookingWindow(show) {
  if (!show) {
    return { valid: false, statusCode: 404, message: 'Showtime not found.' };
  }
  if (show.status === 'CANCELLED') {
    return { valid: false, statusCode: 400, message: 'This show has been cancelled and cannot be booked.' };
  }

  const todayStr = getTodayDateString();
  const maxAdvanceDays = env.SCHEDULER?.MAX_ADVANCE_DAYS ?? 6;
  const validDates = getDateRange(todayStr, maxAdvanceDays + 1);
  const maxDateStr = validDates[validDates.length - 1];

  if (show.show_date < todayStr) {
    return { valid: false, statusCode: 400, message: 'Cannot book a show from a past date.' };
  }
  if (show.show_date > maxDateStr) {
    return {
      valid: false,
      statusCode: 400,
      message: `Booking is only open within ${maxAdvanceDays} days prior to the show date. Selected show (${show.show_date}) is outside the valid booking window.`,
    };
  }

  if (show.show_date === todayStr) {
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    const showStartMinutes = parseTimeToMinutes(show.start_time || show.show_time);
    if (showStartMinutes <= currentMinutes) {
      return {
        valid: false,
        statusCode: 400,
        message: 'Cannot book tickets: this showtime has already started.',
      };
    }
  }

  return { valid: true };
}

/**
 * Recompute and update shows.available_seats from active bookings.
 */
function syncShowAvailableSeats(showId) {
  const showRow = db.prepare(`
    SELECT COALESCE(s.total_seats, sc.total_seats, 72) as total_seats
    FROM shows s
    JOIN screens sc ON s.screen_id = sc.id
    WHERE s.id = ?
  `).get(showId);
  if (!showRow) return;

  const activeBookings = db.prepare(`
    SELECT seat_numbers FROM bookings WHERE show_id = ? AND booking_status != 'CANCELLED'
  `).all(showId);

  let bookedCount = 0;
  for (const b of activeBookings) {
    try {
      const arr = JSON.parse(b.seat_numbers);
      if (Array.isArray(arr)) bookedCount += arr.length;
    } catch {
      // ignore
    }
  }

  const available = Math.max(0, showRow.total_seats - bookedCount);
  db.prepare('UPDATE shows SET available_seats = ? WHERE id = ?').run(available, showId);
}

export async function createBooking(req, res, next) {
  try {
    const { showId, seatNumbers, userEmail, userPhone, paymentMethod = 'Online Gateway' } = req.body;

    if (!showId || !seatNumbers || !Array.isArray(seatNumbers) || seatNumbers.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking request: showId and at least one seat number are required.',
      });
    }

    const uniqueSeats = Array.from(new Set(seatNumbers.map(s => String(s).trim().toUpperCase()).filter(Boolean)));
    if (uniqueSeats.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one valid seat code is required.',
      });
    }

    const currentUserId = req.user ? req.user.id : (req.body.userSessionId || null);
    const userId = req.user ? req.user.id : null;
    const finalEmail = userEmail || (req.user ? req.user.email : 'guest@cinepass.com');
    const finalPhone = userPhone || (req.user ? req.user.phone : '+91 9892827819');

    // Execute entire validation + reservation inside an atomic SQLite IMMEDIATE transaction
    const txResult = withTransaction(() => {
      const show = db.prepare(`
        SELECT s.*, m.title as movie_title, t.name as theater_name,
               sc.rows_count, sc.cols_count, COALESCE(s.total_seats, sc.total_seats, 72) as screen_total_seats
        FROM shows s
        JOIN movies m ON s.movie_id = m.id
        JOIN theaters t ON s.theater_id = t.id
        JOIN screens sc ON s.screen_id = sc.id
        WHERE s.id = ?
      `).get(showId);

      const windowCheck = validateShowBookingWindow(show);
      if (!windowCheck.valid) {
        return { error: true, statusCode: windowCheck.statusCode, body: { success: false, message: windowCheck.message } };
      }

      // Validate seat codes against screen dimensions
      const validRowLetters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].slice(0, show.rows_count || 6);
      const maxCols = show.cols_count || 12;
      const invalidSeats = uniqueSeats.filter(code => {
        const match = code.match(/^([A-H])(\d+)$/);
        if (!match) return true;
        const row = match[1];
        const col = parseInt(match[2], 10);
        return !validRowLetters.includes(row) || col < 1 || col > maxCols;
      });
      if (invalidSeats.length > 0) {
        return {
          error: true,
          statusCode: 400,
          body: { success: false, message: `Invalid seat code(s): ${invalidSeats.join(', ')}.` },
        };
      }

      // Clean expired locks first
      db.prepare("DELETE FROM seat_locks WHERE expires_at < CURRENT_TIMESTAMP").run();

      // 1. Verify no requested seat is already booked
      const existingBookings = db.prepare(`
        SELECT seat_numbers
        FROM bookings
        WHERE show_id = ? AND booking_status != 'CANCELLED'
      `).all(showId);

      const alreadyBooked = [];
      existingBookings.forEach(b => {
        try {
          const seats = JSON.parse(b.seat_numbers);
          seats.forEach(s => {
            if (uniqueSeats.includes(s)) alreadyBooked.push(s);
          });
        } catch {}
      });

      // 2. Verify no requested seat is manually blocked by admin
      const blockedList = db.prepare('SELECT seat_code FROM seat_blocks WHERE show_id = ?').all(showId).map(b => b.seat_code);
      const conflictsWithBlocked = uniqueSeats.filter(s => blockedList.includes(s));

      if (alreadyBooked.length > 0 || conflictsWithBlocked.length > 0) {
        const allUnavailable = Array.from(new Set([...alreadyBooked, ...conflictsWithBlocked]));
        return {
          error: true,
          statusCode: 409,
          body: {
            success: false,
            message: `Seat collision: The following seats are unavailable: ${allUnavailable.join(', ')}. Please select other seats.`,
            unavailableSeats: allUnavailable,
          },
        };
      }

      // 3. Verify no requested seat is actively locked by ANOTHER user
      const activeLocks = db.prepare(`
        SELECT seat_code, locked_by
        FROM seat_locks
        WHERE show_id = ? AND expires_at >= CURRENT_TIMESTAMP
      `).all(showId);

      const lockedByOthers = activeLocks
        .filter(l => uniqueSeats.includes(l.seat_code) && l.locked_by && l.locked_by !== currentUserId)
        .map(l => l.seat_code);

      if (lockedByOthers.length > 0) {
        return {
          error: true,
          statusCode: 409,
          body: {
            success: false,
            message: `Seats currently in checkout by another customer: ${lockedByOthers.join(', ')}. Please try other seats or wait a few minutes.`,
            unavailableSeats: lockedByOthers,
          },
        };
      }

      // Calculate Price based on seat tiers (A,B = Classic front; C,D = Premium middle; E,F = VIP / Recliner back)
      let ticketSubtotal = 0;
      uniqueSeats.forEach(seatCode => {
        const row = seatCode.charAt(0);
        if (row === 'E' || row === 'F') {
          ticketSubtotal += show.price_vip;
        } else if (row === 'C' || row === 'D') {
          ticketSubtotal += show.price_premium;
        } else {
          ticketSubtotal += show.price_classic;
        }
      });

      const convenienceFee = 35.40 + (uniqueSeats.length * 5.0);
      const totalAmount = ticketSubtotal + convenienceFee;

      const bookingRef = `CP-${Math.floor(100000 + Math.random() * 900000)}`;
      const bookingId = `bkg-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
      const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=CINEPASS-${bookingRef}-${encodeURIComponent(show.movie_title)}`;

      db.prepare(`
        INSERT INTO bookings (
          id, booking_reference, user_id, show_id, seat_numbers, total_amount,
          convenience_fee, payment_status, booking_status, qr_code, user_email, user_phone
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'PAID', 'CONFIRMED', ?, ?, ?)
      `).run(
        bookingId,
        bookingRef,
        userId,
        showId,
        JSON.stringify(uniqueSeats),
        totalAmount,
        convenienceFee,
        qrCodeUrl,
        finalEmail,
        finalPhone
      );

      // Record payment in payments table
      const payId = `pay-${bookingId}`;
      const txRef = `TXN-${Math.floor(10000000 + Math.random() * 90000000)}`;
      db.prepare(`
        INSERT INTO payments (id, booking_id, amount, currency, payment_method, transaction_reference, status)
        VALUES (?, ?, ?, 'INR', ?, ?, 'SUCCESS')
      `).run(payId, bookingId, totalAmount, paymentMethod, txRef);

      // Release any temporary seat locks now that seats are confirmed booked
      for (const s of uniqueSeats) {
        db.prepare('DELETE FROM seat_locks WHERE show_id = ? AND seat_code = ?').run(showId, s);
      }

      // Update show available_seats count
      syncShowAvailableSeats(showId);

      return {
        error: false,
        statusCode: 201,
        body: {
          success: true,
          message: 'Booking confirmed successfully!',
          booking: {
            id: bookingId,
            bookingReference: bookingRef,
            movieTitle: show.movie_title,
            theaterName: show.theater_name,
            showDate: show.show_date,
            showTime: show.show_time,
            startTime: show.start_time,
            endTime: show.end_time,
            format: show.format,
            seats: uniqueSeats,
            ticketSubtotal,
            convenienceFee,
            totalAmount,
            paymentStatus: 'PAID',
            paymentMethod,
            qrCode: qrCodeUrl,
            userEmail: finalEmail,
            createdAt: new Date().toISOString(),
          },
        },
      };
    });

    return res.status(txResult.statusCode).json(txResult.body);
  } catch (err) {
    next(err);
  }
}

export async function getBookingByRef(req, res, next) {
  try {
    const { ref } = req.params;

    const booking = db.prepare(`
      SELECT b.*, s.show_date, s.show_time, s.format,
             m.id as movie_id, m.title as movie_title, m.poster_path, m.backdrop_path, m.runtime,
             t.name as theater_name, t.city as theater_city, t.address as theater_address,
             sc.name as screen_name
      FROM bookings b
      JOIN shows s ON b.show_id = s.id
      JOIN movies m ON s.movie_id = m.id
      JOIN theaters t ON s.theater_id = t.id
      JOIN screens sc ON s.screen_id = sc.id
      WHERE b.booking_reference = ? OR b.id = ?
    `).get(ref, ref);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found.',
      });
    }

    const formatted = {
      ...booking,
      seats: JSON.parse(booking.seat_numbers),
    };

    res.json({
      success: true,
      booking: formatted,
    });
  } catch (err) {
    next(err);
  }
}

export async function getUserBookings(req, res, next) {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized. Sign in to view booking history.',
      });
    }

    const bookings = db.prepare(`
      SELECT b.*, s.show_date, s.show_time, s.format,
             m.id as movie_id, m.title as movie_title, m.poster_path, m.backdrop_path,
             t.name as theater_name, t.city as theater_city,
             sc.name as screen_name
      FROM bookings b
      JOIN shows s ON b.show_id = s.id
      JOIN movies m ON s.movie_id = m.id
      JOIN theaters t ON s.theater_id = t.id
      JOIN screens sc ON s.screen_id = sc.id
      WHERE b.user_id = ? OR b.user_email = ?
      ORDER BY b.created_at DESC
    `).all(req.user.id, req.user.email);

    const formatted = bookings.map(b => ({
      ...b,
      seats: JSON.parse(b.seat_numbers),
    }));

    res.json({
      success: true,
      count: formatted.length,
      bookings: formatted,
    });
  } catch (err) {
    next(err);
  }
}

export async function cancelBooking(req, res, next) {
  try {
    const { id } = req.params;

    const booking = db.prepare('SELECT * FROM bookings WHERE id = ? OR booking_reference = ?').get(id, id);
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found.',
      });
    }

    if (booking.booking_status === 'CANCELLED') {
      return res.status(400).json({
        success: false,
        message: 'Booking is already cancelled.',
      });
    }

    // Update booking status and restore show available_seats atomically
    withTransaction(() => {
      db.prepare("UPDATE bookings SET booking_status = 'CANCELLED' WHERE id = ?").run(booking.id);
      syncShowAvailableSeats(booking.show_id);
    });

    // Update or insert payment refund record
    const existingPayment = db.prepare('SELECT id FROM payments WHERE booking_id = ?').get(booking.id);
    if (existingPayment) {
      db.prepare("UPDATE payments SET status = 'REFUNDED', refund_amount = ? WHERE id = ?").run(booking.total_amount, existingPayment.id);
    } else {
      const payId = `pay-ref-${booking.id}`;
      const txRef = `REF-${Math.floor(10000000 + Math.random() * 90000000)}`;
      db.prepare(`
        INSERT INTO payments (id, booking_id, amount, currency, payment_method, transaction_reference, status, refund_amount)
        VALUES (?, ?, ?, 'INR', 'Online Refund', ?, 'REFUNDED', ?)
      `).run(payId, booking.id, booking.total_amount, txRef, booking.total_amount);
    }

    // Record audit log
    const actorId = req.user ? req.user.id : 'customer';
    const actorEmail = req.user ? req.user.email : booking.user_email;
    db.prepare(`
      INSERT INTO admin_audit_logs (id, admin_id, admin_email, action, entity_type, entity_id, details)
      VALUES (?, ?, ?, 'CANCEL_BOOKING', 'BOOKING', ?, ?)
    `).run(
      `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      actorId,
      actorEmail,
      booking.id,
      `Cancelled booking ${booking.booking_reference} for ₹${booking.total_amount}. Seats released.`
    );

    res.json({
      success: true,
      message: 'Booking cancelled successfully. Seats have been released and refund recorded.',
      refundAmount: booking.total_amount,
    });
  } catch (err) {
    next(err);
  }
}

export async function lockSeats(req, res, next) {
  try {
    const { showId, seatNumbers, userSessionId } = req.body;
    if (!showId || !seatNumbers || !Array.isArray(seatNumbers) || seatNumbers.length === 0) {
      return res.status(400).json({ success: false, message: 'showId and seatNumbers array are required.' });
    }

    // Clean expired locks
    db.prepare("DELETE FROM seat_locks WHERE expires_at < CURRENT_TIMESTAMP").run();

    // 1. Check booked seats
    const existingBookings = db.prepare(`
      SELECT seat_numbers FROM bookings WHERE show_id = ? AND booking_status != 'CANCELLED'
    `).all(showId);

    const booked = [];
    existingBookings.forEach(b => {
      try {
        const s = JSON.parse(b.seat_numbers);
        s.forEach(seat => { if (seatNumbers.includes(seat)) booked.push(seat); });
      } catch {}
    });

    // 2. Check blocked seats
    const blocked = db.prepare('SELECT seat_code FROM seat_blocks WHERE show_id = ?').all(showId).map(b => b.seat_code);
    const blockedCollisions = seatNumbers.filter(s => blocked.includes(s));

    // 3. Check active locks held by others
    const currentUserId = req.user ? req.user.id : (userSessionId || null);
    const activeLocks = db.prepare('SELECT seat_code, locked_by FROM seat_locks WHERE show_id = ? AND expires_at >= CURRENT_TIMESTAMP').all(showId);
    const lockedByOthers = activeLocks.filter(l => seatNumbers.includes(l.seat_code) && l.locked_by && l.locked_by !== currentUserId).map(l => l.seat_code);

    const conflicts = Array.from(new Set([...booked, ...blockedCollisions, ...lockedByOthers]));
    if (conflicts.length > 0) {
      return res.status(409).json({
        success: false,
        message: `Seats unavailable: ${conflicts.join(', ')}`,
        unavailableSeats: conflicts,
      });
    }

    // Lock seats for 10 minutes
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    const insertLock = db.prepare(`
      INSERT INTO seat_locks (id, show_id, seat_code, locked_by, expires_at)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(show_id, seat_code) DO UPDATE SET
        locked_by = excluded.locked_by,
        expires_at = excluded.expires_at
    `);

    for (const seat of seatNumbers) {
      const lockId = `lck-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
      insertLock.run(lockId, showId, seat, currentUserId, expiresAt);
    }

    res.json({
      success: true,
      message: 'Seats locked for 10 minutes.',
      lockedSeats: seatNumbers,
      expiresAt,
    });
  } catch (err) {
    next(err);
  }
}

export async function releaseSeats(req, res, next) {
  try {
    const { showId, seatNumbers, userSessionId } = req.body;
    if (!showId || !seatNumbers || !Array.isArray(seatNumbers)) {
      return res.status(400).json({ success: false, message: 'showId and seatNumbers are required.' });
    }

    const currentUserId = req.user ? req.user.id : (userSessionId || null);
    for (const seat of seatNumbers) {
      if (currentUserId) {
        db.prepare('DELETE FROM seat_locks WHERE show_id = ? AND seat_code = ? AND (locked_by = ? OR locked_by IS NULL)').run(showId, seat, currentUserId);
      } else {
        db.prepare('DELETE FROM seat_locks WHERE show_id = ? AND seat_code = ?').run(showId, seat);
      }
    }

    res.json({ success: true, message: 'Seats released.' });
  } catch (err) {
    next(err);
  }
}
