import { Router } from 'express';
import {
  createBooking,
  getBookingByRef,
  getUserBookings,
  cancelBooking,
} from '../controllers/bookingController.js';
import { optionalAuth, requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/', optionalAuth, createBooking);
router.get('/my-bookings', requireAuth, getUserBookings);
router.get('/:ref', getBookingByRef);
router.patch('/:id/cancel', optionalAuth, cancelBooking);

export default router;
