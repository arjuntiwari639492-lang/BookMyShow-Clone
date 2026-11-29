import { Router } from 'express';
import {
  createBooking,
  getBookingByRef,
  getUserBookings,
  cancelBooking,
  lockSeats,
  releaseSeats,
} from '../controllers/bookingController.js';
import { optionalAuth, requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/', requireAuth, createBooking);
router.post('/lock-seats', requireAuth, lockSeats);
router.post('/release-seats', requireAuth, releaseSeats);
router.get('/my-bookings', requireAuth, getUserBookings);
router.get('/:ref', getBookingByRef);
router.patch('/:id/cancel', optionalAuth, cancelBooking);

export default router;
