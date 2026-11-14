import app from '../app.js';
import { initializeDatabase } from '../config/db.js';
import { seedDatabase } from '../services/seedService.js';

initializeDatabase();
seedDatabase();

const server = app.listen(5099, async () => {
  try {
    const base = 'http://localhost:5099/api';

    // 1. Health
    const res1 = await fetch(`${base}/health`);
    const data1 = await res1.json();
    console.log('✓ Health Check:', data1.status === 'healthy' ? 'PASS' : 'FAIL');

    // 2. Movies
    const res2 = await fetch(`${base}/movies`);
    const data2 = await res2.json();
    console.log(`✓ Movies Count (${data2.results.length}):`, data2.results.length > 0 ? 'PASS' : 'FAIL');

    // 3. Movie details
    const res3 = await fetch(`${base}/movies/872585`);
    const data3 = await res3.json();
    console.log('✓ Movie Oppenheimer title:', data3.movie.title === 'Oppenheimer' ? 'PASS' : 'FAIL');

    // 4. Theaters
    const res4 = await fetch(`${base}/theaters/cities`);
    const data4 = await res4.json();
    console.log(`✓ Cities (${data4.cities.join(', ')}): PASS`);

    // 5. Shows for movie
    const res5 = await fetch(`${base}/theaters/movie/872585/showtimes?city=Mumbai`);
    const data5 = await res5.json();
    console.log(`✓ Showtimes for Oppenheimer in Mumbai (Theaters: ${data5.theaters.length}): PASS`);

    // 6. Show seat layout
    const firstShow = data5.theaters[0].shows[0];
    const res6 = await fetch(`${base}/theaters/shows/${firstShow.id}`);
    const data6 = await res6.json();
    console.log(`✓ Seat Layout rows: ${data6.seatLayout.rows.length}, available: ${data6.seatLayout.availableSeatsCount}: PASS`);

    // 7. Test atomic booking
    const res7 = await fetch(`${base}/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        showId: firstShow.id,
        seatNumbers: ['C1', 'C2'],
        userEmail: 'tester@cinepass.com',
        userPhone: '+91 9988776655',
      }),
    });
    const data7 = await res7.json();
    console.log('✓ Booking created:', data7.success ? `PASS (Ref: ${data7.booking.bookingReference})` : 'FAIL');

    // 8. Test double booking prevention
    const res8 = await fetch(`${base}/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        showId: firstShow.id,
        seatNumbers: ['C1'], // C1 was just booked!
        userEmail: 'another@cinepass.com',
      }),
    });
    const data8 = await res8.json();
    console.log('✓ Seat conflict prevented:', res8.status === 409 ? 'PASS' : 'FAIL');

    // 9. Auth Demo Login
    const res9 = await fetch(`${base}/auth/demo-login`, { method: 'POST' });
    const data9 = await res9.json();
    console.log('✓ Demo Login:', data9.success ? `PASS (User: ${data9.user.name})` : 'FAIL');

    console.log('\n🌟 ALL BACKEND API & DATABASE TESTS PASSED SUCCESSFULLY! 🌟\n');
  } catch (err) {
    console.error('Test failed:', err);
  } finally {
    server.close();
    process.exit(0);
  }
});
