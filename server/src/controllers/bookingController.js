import { db } from '../config/db.js';

export async function createBooking(req, res, next) {
  try {
    const { showId, seatNumbers, userEmail, userPhone, paymentMethod = 'Online Gateway' } = req.body;

    if (!showId || !seatNumbers || !Array.isArray(seatNumbers) || seatNumbers.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking request: showId and at least one seat number are required.',
      });
    }

    // Verify Show exists
    const show = db.prepare(`
      SELECT s.*, m.title as movie_title, t.name as theater_name
      FROM shows s
      JOIN movies m ON s.movie_id = m.id
      JOIN theaters t ON s.theater_id = t.id
      WHERE s.id = ?
    `).get(showId);

    if (!show) {
      return res.status(404).json({
        success: false,
        message: 'Showtime not found.',
      });
    }

    // ATOMIC SEAT RESERVATION CHECK
    // Verify no requested seat is already booked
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
          if (seatNumbers.includes(s)) {
            alreadyBooked.push(s);
          }
        });
      } catch {}
    });

    if (alreadyBooked.length > 0) {
      return res.status(409).json({
        success: false,
        message: `Seat collision: The following seats were just taken: ${alreadyBooked.join(', ')}. Please select other seats.`,
        unavailableSeats: alreadyBooked,
      });
    }

    // Calculate Price based on seat tiers
    let ticketSubtotal = 0;
    seatNumbers.forEach(seatCode => {
      const row = seatCode.charAt(0);
      if (row === 'A' || row === 'B') {
        ticketSubtotal += show.price_vip;
      } else if (row === 'C' || row === 'D') {
        ticketSubtotal += show.price_premium;
      } else {
        ticketSubtotal += show.price_classic;
      }
    });

    const convenienceFee = 35.40 + (seatNumbers.length * 5.0);
    const totalAmount = ticketSubtotal + convenienceFee;

    const bookingRef = `CP-${Math.floor(100000 + Math.random() * 900000)}`;
    const bookingId = `bkg-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
    const userId = req.user ? req.user.id : null;
    const finalEmail = userEmail || (req.user ? req.user.email : 'guest@cinepass.com');
    const finalPhone = userPhone || (req.user ? req.user.phone : '+91 9892827819');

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
      JSON.stringify(seatNumbers),
      totalAmount,
      convenienceFee,
      qrCodeUrl,
      finalEmail,
      finalPhone
    );

    res.status(201).json({
      success: true,
      message: 'Booking confirmed successfully!',
      booking: {
        id: bookingId,
        bookingReference: bookingRef,
        movieTitle: show.movie_title,
        theaterName: show.theater_name,
        showDate: show.show_date,
        showTime: show.show_time,
        format: show.format,
        seats: seatNumbers,
        ticketSubtotal,
        convenienceFee,
        totalAmount,
        paymentStatus: 'PAID',
        paymentMethod,
        qrCode: qrCodeUrl,
        userEmail: finalEmail,
        createdAt: new Date().toISOString(),
      },
    });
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

    db.prepare("UPDATE bookings SET booking_status = 'CANCELLED' WHERE id = ?").run(booking.id);

    res.json({
      success: true,
      message: 'Booking cancelled successfully. Refund initiated.',
    });
  } catch (err) {
    next(err);
  }
}
