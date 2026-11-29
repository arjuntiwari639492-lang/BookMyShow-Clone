import { db, withTransaction } from '../config/db.js';
import { env } from '../config/env.js';

// In-process lock to prevent two administrators from running generation simultaneously
let schedulingLock = false;

/**
 * Create a deterministic PRNG (Mulberry32) from an optional string/number seed.
 * If no seed is provided, uses Math.random.
 */
export function createRng(seed) {
  if (seed === undefined || seed === null || seed === '') {
    return () => Math.random();
  }
  let h = 2166136261 >>> 0;
  const str = String(seed);
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let state = h >>> 0;
  return () => {
    state += 0x6D2B79F5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Fisher-Yates shuffle using the provided RNG.
 */
function shuffleArray(items, rng) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Parse "09:00", "23:30", or "09:30 AM" into minutes from midnight.
 */
export function parseTimeToMinutes(timeStr) {
  if (!timeStr) return 0;
  const clean = String(timeStr).trim();
  const match = clean.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!match) return 0;
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const period = match[3] ? match[3].toUpperCase() : null;
  if (period === 'PM' && hours < 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

/**
 * Format minutes from midnight to 24-hour "HH:MM".
 */
export function formatMinutesTo24(totalMinutes) {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${h < 10 ? '0' : ''}${h}:${m < 10 ? '0' : ''}${m}`;
}

/**
 * Format minutes from midnight to 12-hour "hh:mm AM/PM".
 */
export function formatMinutesTo12(totalMinutes) {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  let hours = Math.floor(normalized / 60);
  const minutes = normalized % 60;
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  if (hours === 0) hours = 12;
  return `${hours < 10 ? '0' : ''}${hours}:${minutes < 10 ? '0' : ''}${minutes} ${ampm}`;
}

/**
 * Validate YYYY-MM-DD date string.
 */
export function isValidDateString(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateStr || ''))) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/**
 * Return today's date in YYYY-MM-DD (local time).
 */
export function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Generate an array of YYYY-MM-DD strings starting at startDateStr for `days` days.
 */
export function getDateRange(startDateStr, days = 1) {
  const [y, m, d] = startDateStr.split('-').map(Number);
  const dates = [];
  for (let i = 0; i < days; i++) {
    const dt = new Date(Date.UTC(y, m - 1, d + i));
    dates.push(dt.toISOString().split('T')[0]);
  }
  return dates;
}

/**
 * Build scheduler configuration merging env defaults with per-call overrides.
 */
export function getSchedulerConfig(overrides = {}) {
  const defaults = env.SCHEDULER || {};
  const openingTime = overrides.openingTime || defaults.OPENING_TIME || '09:00';
  const closingTime = overrides.closingTime || defaults.CLOSING_TIME || '23:30';
  const openMin = parseTimeToMinutes(openingTime);
  const closeMin = parseTimeToMinutes(closingTime);

  return {
    openingTime,
    closingTime,
    openMin,
    closeMin,
    defaultDurationMinutes: Number(overrides.defaultDurationMinutes ?? defaults.DEFAULT_DURATION ?? 120),
    intermissionMinutes: Number(overrides.intermissionMinutes ?? defaults.INTERMISSION_MINUTES ?? 15),
    cleaningBufferMinutes: Number(overrides.cleaningBufferMinutes ?? defaults.CLEANING_BUFFER ?? 20),
    slotStepMinutes: Math.max(5, Number(overrides.slotStepMinutes ?? defaults.SLOT_STEP_MINUTES ?? 15)),
    seed: overrides.seed ?? defaults.SEED ?? null,
  };
}

/**
 * Determine time-of-day band for a start minute.
 */
function getTimeBand(startMin) {
  if (startMin < 12 * 60) return 'morning';
  if (startMin < 16 * 60 + 30) return 'afternoon';
  if (startMin < 20 * 60) return 'evening';
  return 'night';
}

/**
 * Determine realistic format & ticket prices based on screen name and time of day.
 */
function computeFormatAndPricing(screen, startMin, rng) {
  const screenName = (screen.name || '').toLowerCase();
  let format = '2D';
  let classic = 190;
  let premium = 280;
  let vip = 450;

  if (screenName.includes('imax')) {
    format = rng() < 0.65 ? 'IMAX 3D' : 'IMAX 2D';
    classic = 280;
    premium = 420;
    vip = 620;
  } else if (screenName.includes('dolby') || screenName.includes('atmos')) {
    format = rng() < 0.3 ? '3D' : '2D';
    classic = 220;
    premium = 320;
    vip = 490;
  }

  // Morning shows are slightly discounted; prime evening/night shows have standard/prime pricing
  if (startMin < 12 * 60) {
    classic = Math.round((classic * 0.85) / 10) * 10;
    premium = Math.round((premium * 0.85) / 10) * 10;
  } else if (startMin >= 18 * 60) {
    classic = Math.round((classic * 1.1) / 10) * 10;
    premium = Math.round((premium * 1.1) / 10) * 10;
    vip = Math.round((vip * 1.1) / 10) * 10;
  }

  return { format, price_classic: classic, price_premium: premium, price_vip: vip, ticket_price: classic };
}

/**
 * Check if a candidate [startMin, endMinWithBuffer] overlaps any existing interval on a screen.
 */
function hasOverlap(intervals, startMin, endMinWithBuffer) {
  for (const iv of intervals) {
    if (startMin < iv.endWithBuffer && endMinWithBuffer > iv.start) {
      return true;
    }
  }
  return false;
}

/**
 * Find all valid candidate start times on a screen for a given effective duration,
 * respecting operating hours, existing intervals (with buffer), and slot step alignment.
 * Avoids huge unnecessary gaps by scoring candidates that sit reasonably close to existing shows
 * or open windows while still distributing across morning/afternoon/evening/night.
 */
function findValidStartTimes(intervals, effectiveDuration, cfg) {
  const { openMin, closeMin, cleaningBufferMinutes, slotStepMinutes } = cfg;
  const candidates = [];

  for (let t = openMin; t + effectiveDuration <= closeMin; t += slotStepMinutes) {
    const endWithBuffer = t + effectiveDuration + cleaningBufferMinutes;
    if (!hasOverlap(intervals, t, endWithBuffer)) {
      candidates.push(t);
    }
  }
  return candidates;
}

/**
 * Pick a randomized valid start time for a screen, preferring:
 * 1) Time bands that are under-represented on the schedule so shows span morning/afternoon/evening/night.
 * 2) Tight-ish placement (within 0..45 min of the start of a free gap) so we don't leave awkward dead gaps.
 */
function pickRandomizedStartTime(candidates, intervals, bandCounts, rng) {
  if (candidates.length === 0) return null;

  // Group candidates by contiguous free gaps so we only pick near gap starts (avoiding huge dead gaps)
  const sortedIntervals = [...intervals].sort((a, b) => a.start - b.start);
  const nearGapCandidates = candidates.filter((t) => {
    // Find the preceding interval end (or openMin if none)
    let prevEnd = candidates[0];
    for (const iv of sortedIntervals) {
      if (iv.endWithBuffer <= t) {
        prevEnd = Math.max(prevEnd, iv.endWithBuffer);
      }
    }
    // Allow up to 60 minutes of randomized offset from the start of the free window
    return (t - prevEnd) <= 60;
  });

  const pool = nearGapCandidates.length > 0 ? nearGapCandidates : candidates;

  // Prefer under-represented time-of-day bands
  const minBandCount = Math.min(
    bandCounts.morning,
    bandCounts.afternoon,
    bandCounts.evening,
    bandCounts.night
  );
  const preferredPool = pool.filter((t) => bandCounts[getTimeBand(t)] <= minBandCount + 1);
  const finalPool = preferredPool.length > 0 ? preferredPool : pool;

  const idx = Math.floor(rng() * finalPool.length);
  return finalPool[idx];
}

/**
 * Pure constraint-based randomized show scheduling algorithm.
 *
 * @param {Array} movies - Eligible movies [{ id, title, runtime, is_upcoming, ... }]
 * @param {Array} screens - Available screens [{ id, theater_id, name, total_seats, ... }]
 * @param {string} date - Target date in YYYY-MM-DD
 * @param {Object} options - Optional config overrides & existingShows
 * @returns {Object} { date, shows, skippedMovies, warnings, stats }
 */
export function generateShowSchedule(movies, screens, date, options = {}) {
  const cfg = getSchedulerConfig(options);
  const rng = createRng(options.seed ?? cfg.seed ?? `${date}-${Date.now()}-${Math.random()}`);
  const warnings = [];
  const skippedMovies = [];

  if (!isValidDateString(date)) {
    throw new Error(`Invalid date format "${date}". Expected YYYY-MM-DD.`);
  }

  if (!Array.isArray(movies) || movies.length === 0) {
    return {
      date,
      shows: [],
      skippedMovies: [],
      warnings: ['No eligible movies available for scheduling.'],
      stats: { totalGenerated: 0, moviesCovered: 0, screensUsed: 0, maxTheoreticalSlots: 0 },
    };
  }

  if (!Array.isArray(screens) || screens.length === 0) {
    return {
      date,
      shows: [],
      skippedMovies: [],
      warnings: ['No cinema screens available for scheduling.'],
      stats: { totalGenerated: 0, moviesCovered: 0, screensUsed: 0, maxTheoreticalSlots: 0 },
    };
  }

  const operatingWindow = cfg.closeMin - cfg.openMin;
  if (operatingWindow <= 0) {
    throw new Error(`Invalid operating hours: opening (${cfg.openingTime}) must be before closing (${cfg.closingTime}).`);
  }

  // Filter movies that can physically fit inside the operating window
  const eligibleMovies = [];
  for (const m of movies) {
    const runtime = (typeof m.runtime === 'number' && m.runtime > 0) ? m.runtime : cfg.defaultDurationMinutes;
    const effectiveDuration = runtime + cfg.intermissionMinutes;
    if (effectiveDuration > operatingWindow) {
      skippedMovies.push({
        movieId: m.id,
        title: m.title,
        reason: `Effective duration (${effectiveDuration}m incl. ${cfg.intermissionMinutes}m intermission) exceeds cinema operating window (${operatingWindow}m).`,
      });
      warnings.push(`Skipped "${m.title}": duration (${effectiveDuration}m) exceeds operating window (${operatingWindow}m).`);
    } else {
      eligibleMovies.push({ ...m, effectiveRuntime: runtime, effectiveDuration });
    }
  }

  if (eligibleMovies.length === 0) {
    return {
      date,
      shows: [],
      skippedMovies,
      warnings: [...warnings, 'No movies fit within the cinema operating window.'],
      stats: { totalGenerated: 0, moviesCovered: 0, screensUsed: 0, maxTheoreticalSlots: 0 },
    };
  }

  // Track occupied intervals per screen and duplicate (movie_id, screen_id) pairs
  const screenIntervals = new Map();
  const scheduledMovieScreenPairs = new Set();
  const bandCounts = { morning: 0, afternoon: 0, evening: 0, night: 0 };

  for (const sc of screens) {
    screenIntervals.set(sc.id, []);
  }

  // Seed existing shows (e.g., preserved booked shows) into occupied intervals
  const existingShows = Array.isArray(options.existingShows) ? options.existingShows : [];
  for (const ex of existingShows) {
    if (ex.status === 'CANCELLED') continue;
    const exStart = parseTimeToMinutes(ex.start_time || ex.show_time);
    const exEnd = ex.end_time
      ? parseTimeToMinutes(ex.end_time)
      : exStart + (ex.runtime > 0 ? ex.runtime : cfg.defaultDurationMinutes) + cfg.intermissionMinutes;
    const list = screenIntervals.get(ex.screen_id);
    if (list) {
      list.push({ start: exStart, end: exEnd, endWithBuffer: exEnd + cfg.cleaningBufferMinutes });
    }
    scheduledMovieScreenPairs.add(`${ex.movie_id}::${ex.screen_id}`);
    bandCounts[getTimeBand(exStart)]++;
  }

  // Calculate maximum theoretical shows across all screens
  const minEffective = Math.min(...eligibleMovies.map(m => m.effectiveDuration));
  const maxPerScreen = Math.max(
    1,
    Math.floor((operatingWindow + cfg.cleaningBufferMinutes) / (minEffective + cfg.cleaningBufferMinutes))
  );
  const maxTheoreticalSlots = maxPerScreen * screens.length;
  const targetShows = options.targetShows
    ? Math.min(options.targetShows, maxTheoreticalSlots)
    : maxTheoreticalSlots;

  const generatedShows = [];
  const moviesScheduledSet = new Set(existingShows.filter(s => s.status !== 'CANCELLED').map(s => s.movie_id));

  const tryAssignMovie = (movie, preferredScreens) => {
    const shuffledScreens = shuffleArray(preferredScreens, rng);
    for (const screen of shuffledScreens) {
      const pairKey = `${movie.id}::${screen.id}`;
      if (scheduledMovieScreenPairs.has(pairKey)) continue;

      const intervals = screenIntervals.get(screen.id) || [];
      const candidates = findValidStartTimes(intervals, movie.effectiveDuration, cfg);
      if (candidates.length === 0) continue;

      const startMin = pickRandomizedStartTime(candidates, intervals, bandCounts, rng);
      if (startMin === null) continue;

      const endMin = startMin + movie.effectiveDuration;
      const endWithBuffer = endMin + cfg.cleaningBufferMinutes;

      // Double-check constraints
      if (endMin > cfg.closeMin) continue;
      if (hasOverlap(intervals, startMin, endWithBuffer)) continue;

      intervals.push({ start: startMin, end: endMin, endWithBuffer });
      screenIntervals.set(screen.id, intervals);
      scheduledMovieScreenPairs.add(pairKey);
      moviesScheduledSet.add(movie.id);
      bandCounts[getTimeBand(startMin)]++;

      const pricing = computeFormatAndPricing(screen, startMin, rng);
      const totalSeats = screen.total_seats || 72;

      generatedShows.push({
        id: `shw-${date.replace(/-/g, '')}-${generatedShows.length + 1}-${Math.floor(rng() * 100000).toString(36)}`,
        movie_id: movie.id,
        movie_title: movie.title,
        theater_id: screen.theater_id,
        screen_id: screen.id,
        show_date: date,
        show_time: formatMinutesTo12(startMin),
        start_time: formatMinutesTo24(startMin),
        end_time: formatMinutesTo24(endMin),
        format: pricing.format,
        price_vip: pricing.price_vip,
        price_premium: pricing.price_premium,
        price_classic: pricing.price_classic,
        ticket_price: pricing.ticket_price,
        total_seats: totalSeats,
        available_seats: totalSeats,
        status: 'SCHEDULED',
        is_auto_generated: 1,
      });

      return true;
    }
    return false;
  };

  // Pass 1: Fairness pass — ensure every eligible movie gets multiple shows (at least 2) per city when capacity permits
  const screensByCity = new Map();
  for (const sc of screens) {
    const cityKey = sc.city || '__default__';
    if (!screensByCity.has(cityKey)) screensByCity.set(cityKey, []);
    screensByCity.get(cityKey).push(sc);
  }

  const minShowsPerMoviePerCity = 2;
  for (let round = 1; round <= minShowsPerMoviePerCity; round++) {
    for (const [cityKey, cityScreens] of screensByCity.entries()) {
      const cityScreenIds = new Set(cityScreens.map(sc => sc.id));
      const cityMovieCounts = new Map();
      for (const s of existingShows) {
        if (s.status !== 'CANCELLED' && cityScreenIds.has(s.screen_id)) {
          cityMovieCounts.set(s.movie_id, (cityMovieCounts.get(s.movie_id) || 0) + 1);
        }
      }
      for (const s of generatedShows) {
        if (cityScreenIds.has(s.screen_id)) {
          cityMovieCounts.set(s.movie_id, (cityMovieCounts.get(s.movie_id) || 0) + 1);
        }
      }

      let priorCounts = null;
      if (options.cityScheduledCounts) {
        if (!options.cityScheduledCounts.has(cityKey)) {
          options.cityScheduledCounts.set(cityKey, new Map());
        }
        priorCounts = options.cityScheduledCounts.get(cityKey);
      }
      const shuffledMoviesPass1 = shuffleArray(eligibleMovies, rng);
      if (priorCounts) {
        shuffledMoviesPass1.sort((a, b) => (priorCounts.get(a.id) || 0) - (priorCounts.get(b.id) || 0));
      }

      for (const movie of shuffledMoviesPass1) {
        if (generatedShows.length >= targetShows) break;
        if ((cityMovieCounts.get(movie.id) || 0) >= round) continue;
        if (tryAssignMovie(movie, cityScreens)) {
          cityMovieCounts.set(movie.id, (cityMovieCounts.get(movie.id) || 0) + 1);
          if (priorCounts) {
            priorCounts.set(movie.id, (priorCounts.get(movie.id) || 0) + 1);
          }
        }
      }
    }
  }

  // Pass 2: Fill remaining capacity across screens & time bands with randomized movie selection
  let attemptsWithoutProgress = 0;
  const maxIdleAttempts = eligibleMovies.length * 2;
  while (generatedShows.length < targetShows && attemptsWithoutProgress < maxIdleAttempts) {
    const roundMovies = shuffleArray(eligibleMovies, rng);
    let placedInRound = false;
    for (const movie of roundMovies) {
      if (generatedShows.length >= targetShows) break;
      if (tryAssignMovie(movie, screens)) {
        placedInRound = true;
      }
    }
    if (!placedInRound) {
      attemptsWithoutProgress++;
    } else {
      attemptsWithoutProgress = 0;
    }
  }

  // Report any eligible movies that could not be scheduled due to capacity
  for (const movie of eligibleMovies) {
    if (!moviesScheduledSet.has(movie.id)) {
      warnings.push(`Insufficient screen capacity on ${date} to schedule "${movie.title}".`);
    }
  }

  const screensUsed = new Set(generatedShows.map(s => s.screen_id)).size;

  return {
    date,
    shows: generatedShows,
    skippedMovies,
    warnings,
    stats: {
      totalGenerated: generatedShows.length,
      moviesCovered: moviesScheduledSet.size,
      totalEligibleMovies: eligibleMovies.length,
      screensUsed,
      totalScreens: screens.length,
      maxTheoreticalSlots,
      bandDistribution: bandCounts,
    },
  };
}

/**
 * Fetch eligible movies and screens from SQLite, and persist generated shows for a single date.
 */
function persistShowsForDate(date, options = {}) {
  const movies = db.prepare(`
    SELECT id, title, runtime, is_upcoming, is_premiere, is_recommended
    FROM movies
    ORDER BY is_premiere DESC, vote_average DESC
  `).all();

  const screens = db.prepare(`
    SELECT sc.id, sc.theater_id, sc.name, sc.total_seats, t.city, t.name as theater_name
    FROM screens sc
    JOIN theaters t ON sc.theater_id = t.id
    ORDER BY t.city ASC, t.name ASC, sc.name ASC
  `).all();

  const existingShows = db.prepare(`
    SELECT s.id, s.movie_id, s.screen_id, s.show_date, s.show_time, s.start_time, s.end_time, s.status,
           COALESCE(m.runtime, ?) as runtime
    FROM shows s
    LEFT JOIN movies m ON s.movie_id = m.id
    WHERE s.show_date = ? AND s.status != 'CANCELLED'
  `).all(env.SCHEDULER?.DEFAULT_DURATION || 120, date);

  // If schedule already exists for this date and force is not set, avoid duplicate generation
  if (existingShows.length > 0 && !options.allowAppend) {
    return {
      date,
      skippedDate: true,
      reason: `Schedule already exists for ${date} (${existingShows.length} shows). Use regenerate to replace unbooked shows.`,
      shows: [],
      warnings: [`Skipped ${date}: ${existingShows.length} shows already exist.`],
      stats: { totalGenerated: 0, existingCount: existingShows.length },
    };
  }

  const result = generateShowSchedule(movies, screens, date, {
    ...options,
    existingShows,
  });

  if (result.shows.length > 0) {
    const insertStmt = db.prepare(`
      INSERT INTO shows (
        id, movie_id, theater_id, screen_id, show_date, show_time,
        start_time, end_time, format, price_vip, price_premium, price_classic,
        ticket_price, total_seats, available_seats, status, is_auto_generated
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const s of result.shows) {
      insertStmt.run(
        s.id,
        s.movie_id,
        s.theater_id,
        s.screen_id,
        s.show_date,
        s.show_time,
        s.start_time,
        s.end_time,
        s.format,
        s.price_vip,
        s.price_premium,
        s.price_classic,
        s.ticket_price,
        s.total_seats,
        s.available_seats,
        s.status,
        s.is_auto_generated
      );
    }
  }

  return result;
}

/**
 * Ensure every city has sufficient screens across its theaters so every movie
 * can receive multiple shows per date without exceeding operating hours.
 */
export function ensureCityScreenCapacity() {
  const movieCount = db.prepare('SELECT COUNT(*) as c FROM movies').get()?.c || 0;
  if (movieCount === 0) return;

  // Each screen fits ~4 shows/day; aim for at least 2 shows per movie per city
  const targetScreensPerCity = Math.min(55, Math.max(4, Math.ceil((movieCount * 2) / 4)));
  const screenFormats = ['Dolby Atmos', 'IMAX 3D Laser', '4DX', 'LUXE', '2D Digital'];

  const theaters = db.prepare('SELECT id, city, screens_count FROM theaters ORDER BY city ASC, id ASC').all();
  const byCity = new Map();
  for (const t of theaters) {
    if (!byCity.has(t.city)) byCity.set(t.city, []);
    byCity.get(t.city).push(t);
  }

  const countScreensInCityStmt = db.prepare(`
    SELECT COUNT(*) as c FROM screens sc JOIN theaters t ON sc.theater_id = t.id WHERE t.city = ?
  `);
  const existingScreensForTheaterStmt = db.prepare('SELECT id FROM screens WHERE theater_id = ?');
  const insertScreenStmt = db.prepare(`
    INSERT OR IGNORE INTO screens (id, theater_id, name, total_seats, rows_count, cols_count)
    VALUES (?, ?, ?, 72, 6, 12)
  `);
  const updateTheaterCountStmt = db.prepare('UPDATE theaters SET screens_count = ? WHERE id = ?');

  for (const [city, cityTheaters] of byCity.entries()) {
    const currentCityScreens = countScreensInCityStmt.get(city)?.c || 0;
    if (currentCityScreens >= targetScreensPerCity) continue;

    const perTheaterTarget = Math.ceil(targetScreensPerCity / cityTheaters.length);
    for (const t of cityTheaters) {
      const existing = existingScreensForTheaterStmt.all(t.id);
      let count = existing.length;
      while (count < perTheaterTarget) {
        count++;
        const fmt = screenFormats[(count - 1) % screenFormats.length];
        insertScreenStmt.run(`scr-${t.id}-${count}`, t.id, `Screen ${count} (${fmt})`);
      }
      if (count > (t.screens_count || 0)) {
        updateTheaterCountStmt.run(count, t.id);
      }
    }
  }
}

/**
 * Generate schedules for a date or date range (e.g. 1 day, 7 days, 30 days).
 * Uses a lock + SQLite IMMEDIATE transaction to prevent concurrent admin race conditions.
 */
export function generateScheduleForRange({ startDate, days = 1, seed = null, allowAppend = false, ...overrides } = {}) {
  if (schedulingLock) {
    const err = new Error('Another schedule generation is currently in progress. Please try again shortly.');
    err.statusCode = 409;
    throw err;
  }

  const targetStart = startDate || getTodayDateString();
  if (!isValidDateString(targetStart)) {
    const err = new Error(`Invalid startDate "${targetStart}". Expected YYYY-MM-DD.`);
    err.statusCode = 400;
    throw err;
  }

  const numDays = Math.min(Math.max(1, Number(days) || 1), 60);
  const dates = getDateRange(targetStart, numDays);

  schedulingLock = true;
  try {
    return withTransaction(() => {
      ensureCityScreenCapacity();
      const perDateResults = [];
      let totalGenerated = 0;
      const allWarnings = [];
      const cityScheduledCounts = new Map();

      for (let i = 0; i < dates.length; i++) {
        const d = dates[i];
        const dateSeed = seed !== null && seed !== undefined && seed !== '' ? `${seed}-${d}` : null;
        const res = persistShowsForDate(d, { ...overrides, seed: dateSeed, allowAppend, cityScheduledCounts });
        perDateResults.push({
          date: d,
          generated: res.stats?.totalGenerated || 0,
          skippedDate: Boolean(res.skippedDate),
          reason: res.reason || null,
          stats: res.stats,
        });
        totalGenerated += res.stats?.totalGenerated || 0;
        if (res.warnings?.length) allWarnings.push(...res.warnings);
      }

      return {
        success: true,
        startDate: targetStart,
        days: numDays,
        totalGenerated,
        dates: perDateResults,
        warnings: allWarnings,
      };
    });
  } finally {
    schedulingLock = false;
  }
}

/**
 * Regenerate eligible future schedules while preserving any shows with active bookings.
 * Unbooked future shows in the range are removed and replaced cleanly.
 */
export function regenerateSchedule({ startDate, days = 7, seed = null, ...overrides } = {}) {
  if (schedulingLock) {
    const err = new Error('Another schedule generation is currently in progress. Please try again shortly.');
    err.statusCode = 409;
    throw err;
  }

  const today = getTodayDateString();
  const targetStart = startDate && startDate >= today ? startDate : today;
  if (!isValidDateString(targetStart)) {
    const err = new Error(`Invalid startDate "${targetStart}". Expected YYYY-MM-DD.`);
    err.statusCode = 400;
    throw err;
  }

  const numDays = Math.min(Math.max(1, Number(days) || 7), 60);
  const dates = getDateRange(targetStart, numDays);

  schedulingLock = true;
  try {
    return withTransaction(() => {
      ensureCityScreenCapacity();
      let preservedBookedShows = 0;
      let removedUnbookedShows = 0;
      let totalGenerated = 0;
      const perDateResults = [];
      const allWarnings = [];
      const cityScheduledCounts = new Map();

      const findShowsStmt = db.prepare(`
        SELECT s.id,
               (SELECT COUNT(*) FROM bookings b WHERE b.show_id = s.id AND b.booking_status != 'CANCELLED') as active_bookings
        FROM shows s
        WHERE s.show_date = ? AND s.status != 'CANCELLED'
      `);

      const deleteLocksStmt = db.prepare('DELETE FROM seat_locks WHERE show_id = ?');
      const deleteBlocksStmt = db.prepare('DELETE FROM seat_blocks WHERE show_id = ?');
      const deleteShowStmt = db.prepare('DELETE FROM shows WHERE id = ?');

      for (const d of dates) {
        const existing = findShowsStmt.all(d);
        let preservedForDate = 0;
        let removedForDate = 0;

        for (const row of existing) {
          if (row.active_bookings > 0) {
            preservedForDate++;
            preservedBookedShows++;
          } else {
            deleteLocksStmt.run(row.id);
            deleteBlocksStmt.run(row.id);
            deleteShowStmt.run(row.id);
            removedForDate++;
            removedUnbookedShows++;
          }
        }

        const dateSeed = seed !== null && seed !== undefined && seed !== '' ? `${seed}-${d}` : null;
        const res = persistShowsForDate(d, { ...overrides, seed: dateSeed, allowAppend: true, cityScheduledCounts });
        totalGenerated += res.stats?.totalGenerated || 0;
        if (res.warnings?.length) allWarnings.push(...res.warnings);

        perDateResults.push({
          date: d,
          preservedBookedShows: preservedForDate,
          removedUnbookedShows: removedForDate,
          generated: res.stats?.totalGenerated || 0,
          stats: res.stats,
        });
      }

      return {
        success: true,
        startDate: targetStart,
        days: numDays,
        preservedBookedShows,
        removedUnbookedShows,
        totalGenerated,
        dates: perDateResults,
        warnings: allWarnings,
      };
    });
  } finally {
    schedulingLock = false;
  }
}

/**
 * Automatically ensure upcoming dates (next N days) have scheduled shows on startup.
 * Only populates dates that currently have 0 scheduled shows; never overwrites existing schedules.
 */
export function ensureUpcomingSchedules(days = env.SCHEDULER?.AUTO_DAYS || 7) {
  try {
    const today = getTodayDateString();
    const res = generateScheduleForRange({ startDate: today, days, allowAppend: false });
    if (res.totalGenerated > 0) {
      console.log(`[Scheduler] Auto-generated ${res.totalGenerated} upcoming show(s) across ${days} day(s) starting ${today}.`);
    } else {
      console.log(`[Scheduler] Upcoming ${days}-day schedule already populated.`);
    }
    return res;
  } catch (err) {
    console.error('[Scheduler] Auto-scheduling error:', err.message);
    return null;
  }
}
