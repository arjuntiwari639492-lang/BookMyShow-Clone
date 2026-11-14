import { Router } from 'express';
import {
  getCities,
  getTheaters,
  getMovieShowtimes,
  getShowDetailsAndSeats,
} from '../controllers/theaterController.js';

const router = Router();

router.get('/cities', getCities);
router.get('/', getTheaters);
router.get('/movie/:movieId/showtimes', getMovieShowtimes);
router.get('/shows/:showId', getShowDetailsAndSeats);

export default router;
