import { Router } from 'express';
import { getMovieReviews, addMovieReview } from '../controllers/reviewController.js';
import { optionalAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/movie/:movieId', getMovieReviews);
router.post('/movie/:movieId', optionalAuth, addMovieReview);

export default router;
