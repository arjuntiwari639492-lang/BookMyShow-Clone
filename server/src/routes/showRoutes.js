import { Router } from 'express';
import {
  getAllShows,
  getShowById,
  getUpcomingShowsByMovie,
  getShowsByDate,
} from '../controllers/showController.js';

const router = Router();

router.get('/', getAllShows);
router.get('/movie/:movieId', getUpcomingShowsByMovie);
router.get('/date/:date', getShowsByDate);
router.get('/:id', getShowById);

export default router;
