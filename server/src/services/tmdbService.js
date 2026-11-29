import { db } from '../config/db.js';
import { env } from '../config/env.js';
import { ensureUpcomingSchedules } from './schedulerService.js';

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';

// TMDB Genre ID to Name Mapping
const TMDB_GENRES = {
  28: 'Action',
  12: 'Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  14: 'Fantasy',
  36: 'History',
  27: 'Horror',
  10402: 'Music',
  9648: 'Mystery',
  10749: 'Romance',
  878: 'Sci-Fi',
  10770: 'TV Movie',
  53: 'Thriller',
  10752: 'War',
  37: 'Western',
};

// Language code to display names common in Indian cinema
const LANGUAGE_MAP = {
  hi: 'Hindi',
  ta: 'Tamil',
  te: 'Telugu',
  ml: 'Malayalam',
  kn: 'Kannada',
  en: 'English, Hindi',
  mr: 'Marathi',
  pa: 'Punjabi',
  bn: 'Bengali',
};

// Fallback high-impact Indian blockbusters for offline / initial state
const CURATED_INDIAN_RELEASES = [
  {
    id: '927342',
    title: 'Kalki 2898 AD',
    overview: 'A modern-day avatar of Vishnu, a Hindu god, who is believed to have descended to earth to protect the world from evil forces in a dystopian future.',
    poster_path: '/tu2am2Fj2JgB2R7a8V5f9qC8V0v.jpg',
    backdrop_path: '/o0pY4c8nC2RjVfHk8Z2M2w7g0X.jpg',
    release_date: '2024-06-27',
    runtime: 181,
    vote_average: 7.6,
    vote_count: 320,
    genres: 'Sci-Fi, Action, Fantasy',
    languages: 'Telugu, Hindi, Tamil',
    is_premiere: 1,
    is_recommended: 1,
    is_upcoming: 0,
    rent_price: 199,
    buy_price: 699,
  },
  {
    id: '1022789',
    title: 'Stree 2: Sarkate Ka Aatank',
    overview: 'After the events of Stree, the town of Chanderi is being haunted again. This time, women are mysteriously abducted by a headless entity called Sarkata.',
    poster_path: '/c5k3hVqXp5b1MvJ7bW9kZ6c5sP.jpg',
    backdrop_path: '/m4q8v6K9b5N3V7c4j6P1r8s5X.jpg',
    release_date: '2024-08-15',
    runtime: 147,
    vote_average: 7.8,
    vote_count: 240,
    genres: 'Comedy, Horror',
    languages: 'Hindi',
    is_premiere: 1,
    is_recommended: 1,
    is_upcoming: 0,
    rent_price: 149,
    buy_price: 599,
  },
  {
    id: '998844',
    title: 'Pushpa 2: The Rule',
    overview: 'Pushpa Raj continues to reign over the red sandalwood smuggling syndicate, clashing with relentless law enforcement and expanding his empire.',
    poster_path: '/m8v5X7a4b1c2k6v9p8s4V5b1.jpg',
    backdrop_path: '/n5j7c4k8b9v2p6s1r8w4x5y2.jpg',
    release_date: '2024-12-05',
    runtime: 175,
    vote_average: 8.4,
    vote_count: 510,
    genres: 'Action, Crime, Thriller',
    languages: 'Telugu, Hindi, Tamil, Kannada',
    is_premiere: 1,
    is_recommended: 1,
    is_upcoming: 0,
    rent_price: 199,
    buy_price: 699,
  },
  {
    id: '1099557',
    title: 'Singham Again',
    overview: 'DCP Bajirao Singham unites with heroes of the cop universe for a cross-border mission to rescue his kidnapped wife Avni from a perilous enemy.',
    poster_path: '/p8v4b5k7c1n2m9s6r4x1y8z2.jpg',
    backdrop_path: '/k4m7v8b2n9s5x1y6c4r8p2w1.jpg',
    release_date: '2024-11-01',
    runtime: 144,
    vote_average: 7.2,
    vote_count: 180,
    genres: 'Action, Drama',
    languages: 'Hindi',
    is_premiere: 1,
    is_recommended: 1,
    is_upcoming: 0,
    rent_price: 149,
    buy_price: 599,
  },
  {
    id: '939243',
    title: 'Devara: Part 1',
    overview: 'An epic action saga set across coastal lands where an uncompromising chieftain faces treacherous betrayals to protect his people.',
    poster_path: '/r2k5v8b1n4m7s9x6c3y1p8z4.jpg',
    backdrop_path: '/s4b8m2n7x1y5c9v3r6p1k8w2.jpg',
    release_date: '2024-09-27',
    runtime: 170,
    vote_average: 7.4,
    vote_count: 220,
    genres: 'Action, Drama, Thriller',
    languages: 'Telugu, Hindi, Tamil',
    is_premiere: 1,
    is_recommended: 1,
    is_upcoming: 0,
    rent_price: 149,
    buy_price: 599,
  },
  {
    id: '937287',
    title: 'Fighter',
    overview: 'Top Indian Air Force aviators face threats across borders and personal tragedies as they defend the airspace against hostile infiltrators.',
    poster_path: '/z1Jjgu2qdUQ4zYk8mC2qW7j8bN.jpg',
    backdrop_path: '/7A1R9v6c8b4M3k5s2n8x1w7y4.jpg',
    release_date: '2024-01-25',
    runtime: 166,
    vote_average: 7.3,
    vote_count: 195,
    genres: 'Action, Thriller, War',
    languages: 'Hindi',
    is_premiere: 1,
    is_recommended: 1,
    is_upcoming: 0,
    rent_price: 149,
    buy_price: 599,
  }
];

/**
 * Perform authenticated request to TMDB API with timeout
 */
async function fetchFromTMDB(endpoint, queryParams = {}) {
  const token = env.TMDB_ACCESS_TOKEN;
  const apiKey = env.TMDB_API_KEY;

  if (!token && !apiKey) {
    return null;
  }

  const url = new URL(`${TMDB_BASE_URL}${endpoint}`);
  Object.entries(queryParams).forEach(([key, val]) => {
    if (val !== undefined && val !== null) {
      url.searchParams.append(key, val);
    }
  });

  if (apiKey) {
    url.searchParams.append('api_key', apiKey);
  }

  const headers = {
    'Accept': 'application/json',
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(url.toString(), {
      headers,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!res.ok) {
      console.warn(`[TMDB Sync] HTTP ${res.status} from ${endpoint}: ${res.statusText}`);
      return null;
    }

    return await res.json();
  } catch (err) {
    clearTimeout(timeoutId);
    if (err.name === 'AbortError') {
      console.warn(`[TMDB Sync] Request to ${endpoint} timed out after 8s.`);
    } else {
      console.warn(`[TMDB Sync] Network error connecting to ${endpoint}: ${err.message}`);
    }
    return null;
  }
}

/**
 * Safely upsert a movie into SQLite database
 * Preserves existing user bookings, shows, theaters, and foreign keys!
 */
export function upsertMovie(movieData) {
  try {
    const stmt = db.prepare(`
      INSERT INTO movies (
        id, title, overview, poster_path, backdrop_path, release_date,
        runtime, vote_average, vote_count, genres, languages,
        is_premiere, is_recommended, is_upcoming, rent_price, buy_price
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        title = excluded.title,
        overview = excluded.overview,
        poster_path = COALESCE(excluded.poster_path, movies.poster_path),
        backdrop_path = COALESCE(excluded.backdrop_path, movies.backdrop_path),
        release_date = COALESCE(excluded.release_date, movies.release_date),
        runtime = CASE WHEN excluded.runtime > 0 THEN excluded.runtime ELSE movies.runtime END,
        vote_average = excluded.vote_average,
        vote_count = excluded.vote_count,
        genres = excluded.genres,
        languages = excluded.languages,
        is_premiere = CASE WHEN excluded.is_premiere = 1 THEN 1 ELSE movies.is_premiere END,
        is_recommended = CASE WHEN excluded.is_recommended = 1 THEN 1 ELSE movies.is_recommended END,
        is_upcoming = CASE WHEN excluded.is_upcoming = 1 THEN 1 ELSE movies.is_upcoming END
    `);

    stmt.run(
      String(movieData.id),
      movieData.title,
      movieData.overview || 'No synopsis available.',
      movieData.poster_path || '',
      movieData.backdrop_path || movieData.poster_path || '',
      movieData.release_date || '',
      movieData.runtime || 120,
      movieData.vote_average || 7.0,
      movieData.vote_count || 100,
      movieData.genres || 'Action, Drama',
      movieData.languages || 'Hindi, English',
      movieData.is_premiere ? 1 : 0,
      movieData.is_recommended ? 1 : 0,
      movieData.is_upcoming ? 1 : 0,
      movieData.rent_price || 149,
      movieData.buy_price || 599
    );

    return true;
  } catch (err) {
    console.error(`[TMDB Sync] Failed to upsert movie ${movieData.id} (${movieData.title}):`, err.message);
    return false;
  }
}

/**
 * Synchronize live movies from TMDB for Indian audience
 */
export async function syncTmdbMovies() {
  console.log('[TMDB Sync] Starting synchronization for Indian audiences...');

  const token = env.TMDB_ACCESS_TOKEN;
  const apiKey = env.TMDB_API_KEY;

  // If no credentials supplied or network unavailable, apply curated latest Indian releases
  if (!token && !apiKey) {
    console.log('[TMDB Sync] No TMDB_ACCESS_TOKEN / TMDB_API_KEY configured. Ensuring latest curated Indian blockbuster releases are present in SQLite...');
    let count = 0;
    for (const m of CURATED_INDIAN_RELEASES) {
      if (upsertMovie(m)) count++;
    }
    console.log(`[TMDB Sync] Verified ${count} current Indian blockbuster titles in database.`);
    return;
  }

  let totalUpdated = 0;

  try {
    // 1. Fetch currently playing movies in India
    const nowPlayingData = await fetchFromTMDB('/movie/now_playing', {
      region: 'IN',
      page: 1,
    });

    // 2. Fetch trending movies this week
    const trendingData = await fetchFromTMDB('/trending/movie/week', {
      region: 'IN',
    });

    // 3. Fetch upcoming releases in India
    const upcomingData = await fetchFromTMDB('/movie/upcoming', {
      region: 'IN',
      page: 1,
    });

    const candidates = new Map();

    const processResults = (list = [], flags = {}) => {
      list.forEach((m) => {
        if (!m || !m.id || (!m.backdrop_path && !m.poster_path)) return;
        const existing = candidates.get(m.id) || {};

        const genreNames = (m.genre_ids || [])
          .map((gid) => TMDB_GENRES[gid])
          .filter(Boolean)
          .slice(0, 3)
          .join(', ');

        const langName = LANGUAGE_MAP[m.original_language] || (m.original_language ? `${m.original_language.toUpperCase()}, English` : 'Hindi, English');

        candidates.set(m.id, {
          id: String(m.id),
          title: m.title || m.original_title,
          overview: m.overview || existing.overview || 'No synopsis provided.',
          poster_path: m.poster_path || existing.poster_path || '',
          backdrop_path: m.backdrop_path || m.poster_path || existing.backdrop_path || '',
          release_date: m.release_date || existing.release_date || '',
          runtime: existing.runtime || 135,
          vote_average: m.vote_average ? parseFloat(m.vote_average.toFixed(1)) : (existing.vote_average || 7.5),
          vote_count: m.vote_count || existing.vote_count || 150,
          genres: genreNames || existing.genres || 'Action, Drama',
          languages: langName,
          is_premiere: flags.is_premiere || existing.is_premiere || 0,
          is_recommended: flags.is_recommended || existing.is_recommended || 1,
          is_upcoming: flags.is_upcoming || existing.is_upcoming || 0,
          rent_price: 149,
          buy_price: 599,
        });
      });
    };

    if (nowPlayingData && nowPlayingData.results) {
      processResults(nowPlayingData.results, { is_premiere: 1, is_recommended: 1 });
    }

    if (trendingData && trendingData.results) {
      processResults(trendingData.results, { is_recommended: 1 });
    }

    if (upcomingData && upcomingData.results) {
      processResults(upcomingData.results, { is_upcoming: 1 });
    }

    if (candidates.size > 0) {
      for (const movie of candidates.values()) {
        if (upsertMovie(movie)) {
          totalUpdated++;
        }
      }
      console.log(`[TMDB Sync] Successfully synchronized ${totalUpdated} live movies from TMDB into SQLite!`);
      ensureUpcomingSchedules();
    } else {
      console.warn('[TMDB Sync] Could not fetch remote listings. Retaining and ensuring local SQLite titles.');
      for (const m of CURATED_INDIAN_RELEASES) {
        upsertMovie(m);
      }
    }
  } catch (err) {
    console.error('[TMDB Sync] Unexpected error during sync:', err.message);
  }
}

/**
 * Start initial sync and recurring interval (every 6 hours)
 */
export function startTmdbSync() {
  // Run asynchronously without blocking server start
  setTimeout(() => {
    syncTmdbMovies().catch((err) => {
      console.error('[TMDB Sync] Background sync error:', err.message);
    });
  }, 1000);

  // Periodic refresh every 6 hours
  const interval = setInterval(() => {
    syncTmdbMovies().catch((err) => {
      console.error('[TMDB Sync] Periodic refresh error:', err.message);
    });
  }, 6 * 60 * 60 * 1000);

  // Do not block Node event loop from terminating cleanly
  if (interval.unref) interval.unref();
}
