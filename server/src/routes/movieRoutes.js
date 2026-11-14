import { Router } from 'express';
import {
  getAllMovies,
  getHeroBanners,
  getMovieById,
  getMovieCast,
  getSimilarMovies,
} from '../controllers/movieController.js';

const router = Router();

router.get('/', getAllMovies);
router.get('/hero-banners', getHeroBanners);
router.get('/:id', getMovieById);
router.get('/:id/cast', getMovieCast);
router.get('/:id/similar', getSimilarMovies);

export default router;
