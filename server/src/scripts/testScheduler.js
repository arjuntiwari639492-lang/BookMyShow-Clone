import assert from 'node:assert/strict';
import { db, initializeDatabase } from '../config/db.js';
import { seedDatabase } from '../services/seedService.js';
import {
  generateShowSchedule,
  generateScheduleForRange,
  regenerateSchedule,
  parseTimeToMinutes,
  getDateRange,
  getTodayDateString,
} from '../services/schedulerService.js';
import * as showController from '../controllers/showController.js';
import * as bookingController from '../controllers/bookingController.js';

initializeDatabase();
seedDatabase();

function mockRes() {
  return {
    statusCode: 200,
    data: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.data = payload;
      return this;
    },
  };
}

async function runTests() {
  console.log('=== 1. Pure Algorithm & Constraint Tests ===');

  const sampleMovies = [
    { id: 'm1', title: 'Short Film', runtime: 95 },
    { id: 'm2', title: 'Epic Drama', runtime: 180 },
    { id: 'm3', title: 'Missing Runtime Movie', runtime: null }, // should default to 120m
    { id: 'm4', title: 'Too Long Movie', runtime: 900 }, // exceeds 09:00-23:30 (870m)
  ];
  const sampleScreens = [
    { id: 'sc1', theater_id: 'th1', name: 'Screen 1 (Dolby Atmos)', total_seats: 72 },
    { id: 'sc2', theater_id: 'th1', name: 'Screen 2 (IMAX)', total_seats: 72 },
  ];

  const testDate = '2026-12-15';
  const res1 = generateShowSchedule(sampleMovies, sampleScreens, testDate, { seed: 'debug-seed-42' });
  const res2 = generateShowSchedule(sampleMovies, sampleScreens, testDate, { seed: 'debug-seed-42' });

  // Deterministic seed check
  assert.deepEqual(
    res1.shows.map(s => `${s.movie_id}@${s.screen_id}@${s.start_time}`),
    res2.shows.map(s => `${s.movie_id}@${s.screen_id}@${s.start_time}`),
    'Deterministic seed must reproduce identical schedules'
  );
  console.log('✓ Deterministic seed reproduces identical schedules');

  // Too long movie skipped
  assert.equal(res1.skippedMovies.length, 1);
  assert.equal(res1.skippedMovies[0].movieId, 'm4');
  console.log('✓ Movie exceeding operating window is skipped with warning');

  // Every eligible movie gets at least 1 show
  const scheduledMovieIds = new Set(res1.shows.map(s => s.movie_id));
  assert.ok(scheduledMovieIds.has('m1') && scheduledMovieIds.has('m2') && scheduledMovieIds.has('m3'));
  console.log('✓ Every eligible movie receives at least one show');

  // Operating hours & no-overlap & buffer check
  const openMin = parseTimeToMinutes('09:00');
  const closeMin = parseTimeToMinutes('23:30');
  const byScreen = new Map();
  for (const s of res1.shows) {
    const start = parseTimeToMinutes(s.start_time);
    const end = parseTimeToMinutes(s.end_time);
    assert.ok(start >= openMin, `Start ${s.start_time} before opening`);
    assert.ok(end <= closeMin, `End ${s.end_time} after closing`);
    if (!byScreen.has(s.screen_id)) byScreen.set(s.screen_id, []);
    byScreen.get(s.screen_id).push({ start, end, movie_id: s.movie_id });
  }
  for (const [screenId, slots] of byScreen.entries()) {
    slots.sort((a, b) => a.start - b.start);
    const seenMovies = new Set();
    for (let i = 0; i < slots.length; i++) {
      assert.ok(!seenMovies.has(slots[i].movie_id), `Duplicate movie ${slots[i].movie_id} on ${screenId}`);
      seenMovies.add(slots[i].movie_id);
      if (i > 0) {
        assert.ok(
          slots[i].start >= slots[i - 1].end + 20,
          `Buffer violation on ${screenId}: ${slots[i - 1].end} -> ${slots[i].start}`
        );
      }
    }
  }
  console.log('✓ Operating hours, 20m cleaning buffer, and no-overlap/no-duplicate constraints satisfied');

  // Edge cases: empty movies / empty screens
  const emptyMoviesRes = generateShowSchedule([], sampleScreens, testDate);
  assert.equal(emptyMoviesRes.shows.length, 0);
  const emptyScreensRes = generateShowSchedule(sampleMovies, [], testDate);
  assert.equal(emptyScreensRes.shows.length, 0);
  console.log('✓ Empty movies and empty screens edge cases handled cleanly');

  console.log('\n=== 2. Database Scheduling, Regeneration & Booking Integration ===');
  const futureDate = getDateRange(getTodayDateString(), 6)[5]; // 5 days from today (within 6-day booking window)
  const tooFarDate = getDateRange(getTodayDateString(), 8)[7]; // 7 days from today (outside 6-day booking window)

  // Clean any test artifacts on futureDate and tooFarDate first
  db.prepare('DELETE FROM shows WHERE show_date IN (?, ?)').run(futureDate, tooFarDate);

  const genRes = generateScheduleForRange({ startDate: futureDate, days: 1, seed: 'int-test-1' });
  assert.ok(genRes.totalGenerated > 0, 'Should generate shows in DB');
  console.log(`✓ Generated ${genRes.totalGenerated} shows in SQLite for ${futureDate}`);

  // Duplicate generation prevention
  const dupRes = generateScheduleForRange({ startDate: futureDate, days: 1 });
  assert.equal(dupRes.totalGenerated, 0);
  assert.equal(dupRes.dates[0].skippedDate, true);
  console.log('✓ Duplicate schedule generation prevented for existing date');

  // Book a seat on the first generated show
  const firstShow = db.prepare('SELECT * FROM shows WHERE show_date = ? LIMIT 1').get(futureDate);
  assert.ok(firstShow);
  const initialAvailable = firstShow.available_seats;

  let bRes = mockRes();
  await bookingController.createBooking(
    {
      body: {
        showId: firstShow.id,
        seatNumbers: ['C1', 'C2'],
        userEmail: 'scheduler-test@cinepass.com',
      },
      user: null,
    },
    bRes,
    (err) => { throw err; }
  );
  assert.equal(bRes.statusCode, 201);
  const bookingId = bRes.data.booking.id;
  const updatedShow = db.prepare('SELECT available_seats FROM shows WHERE id = ?').get(firstShow.id);
  assert.equal(updatedShow.available_seats, initialAvailable - 2);
  console.log(`✓ Booking created (${bRes.data.booking.bookingReference}); available_seats updated ${initialAvailable} -> ${updatedShow.available_seats}`);

  // Double booking prevention
  bRes = mockRes();
  await bookingController.createBooking(
    {
      body: {
        showId: firstShow.id,
        seatNumbers: ['C1'],
        userEmail: 'other@cinepass.com',
      },
      user: null,
    },
    bRes,
    (err) => { throw err; }
  );
  assert.equal(bRes.statusCode, 409);
  console.log('✓ Concurrent/double booking of same seat rejected with 409');

  // Regeneration preserves booked show & booking
  const regenRes = regenerateSchedule({ startDate: futureDate, days: 1, seed: 'regen-seed-2' });
  assert.equal(regenRes.preservedBookedShows, 1);
  const preservedShow = db.prepare('SELECT * FROM shows WHERE id = ?').get(firstShow.id);
  assert.ok(preservedShow, 'Booked show must be preserved during regeneration');
  const preservedBooking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
  assert.equal(preservedBooking.booking_status, 'CONFIRMED');
  console.log(`✓ Regeneration preserved 1 booked show and replaced ${regenRes.removedUnbookedShows} unbooked shows`);

  // Verify cancelled show cannot be booked
  const anotherShow = db.prepare('SELECT * FROM shows WHERE show_date = ? AND id != ? LIMIT 1').get(futureDate, firstShow.id);
  if (anotherShow) {
    db.prepare("UPDATE shows SET status = 'CANCELLED' WHERE id = ?").run(anotherShow.id);
    bRes = mockRes();
    await bookingController.createBooking(
      { body: { showId: anotherShow.id, seatNumbers: ['D1'], userEmail: 'x@cinepass.com' }, user: null },
      bRes,
      (err) => { throw err; }
    );
    assert.equal(bRes.statusCode, 400);
    console.log('✓ Booking a cancelled show rejected with 400');
  }

  // Verify public show controller endpoints
  let sRes = mockRes();
  await showController.getShowsByDate({ params: { date: futureDate }, query: {} }, sRes, (err) => { throw err; });
  assert.equal(sRes.statusCode, 200);
  assert.ok(sRes.data.shows.length > 0);
  console.log(`✓ GET /api/shows/date/${futureDate} returned ${sRes.data.shows.length} scheduled shows`);

  // Verify booking beyond 6-day advance window is rejected with 400
  const farGenRes = generateScheduleForRange({ startDate: tooFarDate, days: 1, seed: 'far-test-1' });
  const farShow = db.prepare('SELECT * FROM shows WHERE show_date = ? LIMIT 1').get(tooFarDate);
  if (farShow) {
    bRes = mockRes();
    await bookingController.createBooking(
      { body: { showId: farShow.id, seatNumbers: ['E1'], userEmail: 'far@cinepass.com' }, user: null },
      bRes,
      (err) => { throw err; }
    );
    assert.equal(bRes.statusCode, 400);
    console.log('✓ Booking beyond 6-day advance window rejected with 400');
  }

  // Clean up test booking and test date shows so DB stays clean
  db.prepare('DELETE FROM bookings WHERE id = ?').run(bookingId);
  db.prepare('DELETE FROM shows WHERE show_date IN (?, ?)').run(futureDate, tooFarDate);

  console.log('\n🎉 ALL SCHEDULING & BOOKING TESTS PASSED!');
}

runTests().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
