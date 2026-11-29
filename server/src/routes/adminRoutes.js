import { Router } from 'express';
import { requireAuth, requireAdmin } from '../middleware/authMiddleware.js';
import {
  getDashboardStats,
  getShows,
  createShow,
  updateShow,
  deleteShow,
  cancelShow,
  generateShowsSchedule,
  regenerateShowsSchedule,
  getTheaters,
  createTheater,
  updateTheater,
  deleteTheater,
  getTheaterScreens,
  createScreen,
  getShowSeatDetails,
  blockSeats,
  releaseSeats,
  getBookings,
  getPayments,
  getAuditLogs,
} from '../controllers/adminController.js';
import { cancelBooking } from '../controllers/bookingController.js';

const router = Router();

// Protect all routes with auth + admin role
router.use(requireAuth, requireAdmin);

// Dashboard
router.get('/dashboard', getDashboardStats);

// Shows
router.get('/shows', getShows);
router.post('/shows', createShow);
router.post('/shows/generate', generateShowsSchedule);
router.post('/shows/regenerate', regenerateShowsSchedule);
router.put('/shows/:id', updateShow);
router.patch('/shows/:id/cancel', cancelShow);
router.delete('/shows/:id', deleteShow);

// Theaters & Screens
router.get('/theaters', getTheaters);
router.post('/theaters', createTheater);
router.put('/theaters/:id', updateTheater);
router.delete('/theaters/:id', deleteTheater);
router.get('/theaters/:theaterId/screens', getTheaterScreens);
router.post('/theaters/:theaterId/screens', createScreen);

// Seats
router.get('/shows/:showId/seats', getShowSeatDetails);
router.post('/shows/:showId/seats/block', blockSeats);
router.post('/shows/:showId/seats/release', releaseSeats);

// Bookings & Payments
router.get('/bookings', getBookings);
router.patch('/bookings/:id/cancel', cancelBooking);
router.get('/payments', getPayments);

// Audit Logs
router.get('/logs', getAuditLogs);

export default router;
