import { db } from '../config/db.js';

export async function getAllMovies(req, res, next) {
  try {
    const { category, search, limit } = req.query;
    let query = 'SELECT * FROM movies WHERE 1=1';
    const params = [];

    if (search) {
      query += ' AND (title LIKE ? OR genres LIKE ? OR overview LIKE ?)';
      const term = `%${search.trim()}%`;
      params.push(term, term, term);
    }

    if (category === 'premiere') {
      query += ' AND is_premiere = 1';
    } else if (category === 'recommended') {
      query += ' AND is_recommended = 1';
    } else if (category === 'upcoming') {
      query += ' AND is_upcoming = 1';
    }

    query += ' ORDER BY vote_average DESC';

    if (limit) {
      query += ' LIMIT ?';
      params.push(parseInt(limit, 10));
    }

    const movies = db.prepare(query).all(...params);

    // Format fields for frontend compatibility (e.g., original_title, poster_path, backdrop_path)
    const formatted = movies.map(m => ({
      ...m,
      original_title: m.title,
      genres_list: m.genres ? m.genres.split(',').map(g => g.trim()) : [],
      languages_list: m.languages ? m.languages.split(',').map(l => l.trim()) : [],
    }));

    res.json({
      success: true,
      count: formatted.length,
      results: formatted,
    });
  } catch (err) {
    next(err);
  }
}

export async function getHeroBanners(req, res, next) {
  try {
    // Prioritize latest currently playing, premiere, and top-rated movies with valid backdrops
    const banners = db.prepare(`
      SELECT id, title as original_title, title, overview, backdrop_path, poster_path,
             release_date, vote_average, vote_count, genres, runtime
      FROM movies
      WHERE backdrop_path IS NOT NULL AND backdrop_path != ''
      ORDER BY 
        is_premiere DESC,
        release_date DESC,
        vote_average DESC
      LIMIT 8
    `).all();

    res.json({
      success: true,
      results: banners,
    });
  } catch (err) {
    next(err);
  }
}

export async function getMovieById(req, res, next) {
  try {
    const { id } = req.params;
    const movie = db.prepare('SELECT * FROM movies WHERE id = ?').get(id);

    if (!movie) {
      return res.status(404).json({
        success: false,
        message: 'Movie not found.',
      });
    }

    // Cast members
    const cast = db.prepare('SELECT * FROM cast_members WHERE movie_id = ? ORDER BY order_index ASC').all(id);

    // Reviews
    const reviews = db.prepare('SELECT * FROM reviews WHERE movie_id = ? ORDER BY created_at DESC').all(id);

    const formattedMovie = {
      ...movie,
      original_title: movie.title,
      genres: movie.genres ? movie.genres.split(',').map(g => ({ name: g.trim() })) : [],
      languages_list: movie.languages ? movie.languages.split(',').map(l => l.trim()) : [],
      cast,
      reviews,
    };

    res.json({
      success: true,
      movie: formattedMovie,
    });
  } catch (err) {
    next(err);
  }
}

export async function getMovieCast(req, res, next) {
  try {
    const { id } = req.params;
    const cast = db.prepare(`
      SELECT id, original_name, character, profile_path, order_index
      FROM cast_members
      WHERE movie_id = ?
      ORDER BY order_index ASC
    `).all(id);

    res.json({
      success: true,
      cast,
    });
  } catch (err) {
    next(err);
  }
}

export async function getSimilarMovies(req, res, next) {
  try {
    const { id } = req.params;
    const current = db.prepare('SELECT genres FROM movies WHERE id = ?').get(id);

    let query = 'SELECT * FROM movies WHERE id != ?';
    const params = [id];

    if (current && current.genres) {
      const primaryGenre = current.genres.split(',')[0].trim();
      query += ' AND genres LIKE ?';
      params.push(`%${primaryGenre}%`);
    }

    query += ' LIMIT 6';
    let similar = db.prepare(query).all(...params);

    if (similar.length === 0) {
      similar = db.prepare('SELECT * FROM movies WHERE id != ? LIMIT 6').all(id);
    }

    const formatted = similar.map(m => ({
      ...m,
      original_title: m.title,
    }));

    res.json({
      success: true,
      results: formatted,
    });
  } catch (err) {
    next(err);
  }
}
