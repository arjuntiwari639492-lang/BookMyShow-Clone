import { db } from '../config/db.js';

export async function getMovieReviews(req, res, next) {
  try {
    const { movieId } = req.params;
    const reviews = db.prepare('SELECT * FROM reviews WHERE movie_id = ? ORDER BY created_at DESC').all(movieId);

    res.json({
      success: true,
      count: reviews.length,
      reviews,
    });
  } catch (err) {
    next(err);
  }
}

export async function addMovieReview(req, res, next) {
  try {
    const { movieId } = req.params;
    const { rating, comment, userName } = req.body;

    if (!rating || !comment) {
      return res.status(400).json({
        success: false,
        message: 'Rating and comment are required.',
      });
    }

    const reviewId = `rev-${Date.now()}`;
    const author = userName || (req.user ? req.user.name : 'Movie Enthusiast');

    db.prepare(`
      INSERT INTO reviews (id, movie_id, user_name, rating, comment)
      VALUES (?, ?, ?, ?, ?)
    `).run(reviewId, movieId, author, parseFloat(rating), comment.trim());

    res.status(201).json({
      success: true,
      message: 'Review submitted successfully!',
      review: {
        id: reviewId,
        movie_id: movieId,
        user_name: author,
        rating: parseFloat(rating),
        comment: comment.trim(),
        created_at: new Date().toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
}
