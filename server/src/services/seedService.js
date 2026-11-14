import { db } from '../config/db.js';
import bcrypt from 'bcryptjs';

export function seedDatabase() {
  const existingMovies = db.prepare('SELECT COUNT(*) as count FROM movies').get();
  if (existingMovies && existingMovies.count > 0) {
    console.log(`[Seed] Database already seeded with ${existingMovies.count} movies.`);
    return;
  }

  console.log('[Seed] Seeding fresh database with entertainment catalog...');

  // 1. Seed Users
  const salt = bcrypt.genSaltSync(10);
  const userPasswordHash = bcrypt.hashSync('password123', salt);
  const adminPasswordHash = bcrypt.hashSync('admin123', salt);

  const insertUser = db.prepare(`
    INSERT INTO users (id, name, email, password_hash, role, phone)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  insertUser.run('usr-demo-01', 'Demo Explorer', 'demo@cinepass.com', userPasswordHash, 'user', '+91 9876543210');
  insertUser.run('usr-admin-01', 'System Administrator', 'admin@cinepass.com', adminPasswordHash, 'admin', '+91 9999888877');

  // 2. Seed Movies
  const insertMovie = db.prepare(`
    INSERT INTO movies (
      id, title, overview, poster_path, backdrop_path, release_date,
      runtime, vote_average, vote_count, genres, languages,
      is_premiere, is_recommended, is_upcoming, rent_price, buy_price, trailer_url
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const movies = [
    {
      id: '872585',
      title: 'Oppenheimer',
      overview: 'The story of J. Robert Oppenheimer’s role in the development of the atomic bomb during World War II, exploring the profound moral, scientific, and political dilemmas of the atomic age.',
      poster_path: '/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg',
      backdrop_path: '/rLb2cwF3Pazuxaj0sRXQ037tGI1.jpg',
      release_date: '2023-07-19',
      runtime: 180,
      vote_average: 8.3,
      vote_count: 7850,
      genres: 'Drama, History, Biography',
      languages: 'English, Hindi',
      is_premiere: 1,
      is_recommended: 1,
      is_upcoming: 0,
      rent_price: 149,
      buy_price: 599,
      trailer_url: 'https://www.youtube.com/watch?v=uYPbbksJxIg',
    },
    {
      id: '976573',
      title: 'Elemental',
      overview: 'In a city where fire, water, land, and air residents live together, a fiery young woman and a go-with-the-flow guy discover how much they truly have in common.',
      poster_path: '/4Y1WNkd88JXmGfhtWR7dmDAo1T2.jpg',
      backdrop_path: '/jZIYaISP3GBSrVOPfrp98AMa8Ng.jpg',
      release_date: '2023-06-14',
      runtime: 102,
      vote_average: 7.8,
      vote_count: 3600,
      genres: 'Animation, Comedy, Family, Fantasy',
      languages: 'English, Hindi, Tamil',
      is_premiere: 1,
      is_recommended: 1,
      is_upcoming: 0,
      rent_price: 149,
      buy_price: 499,
      trailer_url: 'https://www.youtube.com/watch?v=hXzcyx9V0xw',
    },
    {
      id: '678512',
      title: 'Sound of Freedom',
      overview: 'The incredible true story of a former government agent who embarks on a dangerous mission to rescue children from ruthless traffickers in the depths of the Colombian jungle.',
      poster_path: '/kSf9svfL2WrKeuK8W08xeR5lTn8.jpg',
      backdrop_path: '/waBWlJlMpyFb7STkFHfFvJKgwww.jpg',
      release_date: '2023-07-03',
      runtime: 131,
      vote_average: 8.1,
      vote_count: 2450,
      genres: 'Action, Drama, Biography',
      languages: 'English, Spanish',
      is_premiere: 0,
      is_recommended: 1,
      is_upcoming: 0,
      rent_price: 129,
      buy_price: 499,
      trailer_url: 'https://www.youtube.com/watch?v=7oZE2nod4i0',
    },
    {
      id: '864168',
      title: 'Joy Ride',
      overview: 'When Audrey’s business trip to Asia goes sideways, she enlists the aid of Lolo, Kat, and Deadeye. Their epic journey of bonding and wild debauchery reveals what it means to love who you are.',
      poster_path: '/lTZ3r9NBdbrR6NA90v3hFYqd6TC.jpg',
      backdrop_path: '/fIQfdZ6fqf9mIbqBaexbgIEIk5K.jpg',
      release_date: '2023-06-22',
      runtime: 95,
      vote_average: 6.6,
      vote_count: 980,
      genres: 'Comedy, Adventure',
      languages: 'English',
      is_premiere: 0,
      is_recommended: 1,
      is_upcoming: 0,
      rent_price: 119,
      buy_price: 399,
      trailer_url: 'https://www.youtube.com/watch?v=5rT8gWf6K7A',
    },
    {
      id: '693134',
      title: 'Dune: Part Two',
      overview: 'Paul Atreides unites with Chani and the Fremen while seeking revenge against the conspirators who destroyed his family. Facing a choice between love and the fate of the universe, he prevents a terrible future.',
      poster_path: '/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg',
      backdrop_path: '/xOMo8BRK7PfcJv9JCnx7s520DRq.jpg',
      release_date: '2024-03-01',
      runtime: 166,
      vote_average: 8.5,
      vote_count: 4200,
      genres: 'Sci-Fi, Adventure, Action',
      languages: 'English, Hindi, Telugu',
      is_premiere: 1,
      is_recommended: 1,
      is_upcoming: 0,
      rent_price: 199,
      buy_price: 699,
      trailer_url: 'https://www.youtube.com/watch?v=Way9Dexny3w',
    },
    {
      id: '346698',
      title: 'Barbie',
      overview: 'To live in Barbie Land is to be a perfect being in a perfect place. Unless you have a full-on existential crisis. Or you’re a Ken.',
      poster_path: '/iuFNMS8U5cb6xfzi51Dbkovj7vM.jpg',
      backdrop_path: '/ctMserH8g2SeOAnCw5gFjdQF8mo.jpg',
      release_date: '2023-07-21',
      runtime: 114,
      vote_average: 7.2,
      vote_count: 8200,
      genres: 'Comedy, Fantasy, Adventure',
      languages: 'English, Hindi',
      is_premiere: 1,
      is_recommended: 1,
      is_upcoming: 0,
      rent_price: 149,
      buy_price: 599,
      trailer_url: 'https://www.youtube.com/watch?v=pBk4NYhWNMM',
    },
    {
      id: '569094',
      title: 'Spider-Man: Across the Spider-Verse',
      overview: 'After reuniting with Gwen Stacy, Brooklyn’s full-time friendly neighborhood Spider-Man is catapulted across the Multiverse, encountering the Spider-Society charged with protecting existence.',
      poster_path: '/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg',
      backdrop_path: '/4HodYYKEIsGOdinkGi2Ucz6X9i0.jpg',
      release_date: '2023-06-02',
      runtime: 140,
      vote_average: 8.4,
      vote_count: 6100,
      genres: 'Animation, Action, Adventure, Sci-Fi',
      languages: 'English, Hindi, Tamil, Telugu',
      is_premiere: 0,
      is_recommended: 1,
      is_upcoming: 0,
      rent_price: 149,
      buy_price: 599,
      trailer_url: 'https://www.youtube.com/watch?v=cqGjhVJWtEg',
    },
    {
      id: '157336',
      title: 'Interstellar',
      overview: 'The adventures of a group of explorers who make use of a newly discovered wormhole to surpass the limitations on human space travel and conquer the vast distances involved in an interstellar voyage.',
      poster_path: '/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg',
      backdrop_path: '/rAiYTsqBk79voMp4e6smOlx252U.jpg',
      release_date: '2014-11-05',
      runtime: 169,
      vote_average: 8.4,
      vote_count: 34000,
      genres: 'Adventure, Drama, Sci-Fi',
      languages: 'English, Hindi',
      is_premiere: 0,
      is_recommended: 0,
      is_upcoming: 1,
      rent_price: 129,
      buy_price: 499,
      trailer_url: 'https://www.youtube.com/watch?v=zSWdZVtXT7E',
    }
  ];

  movies.forEach(m => {
    insertMovie.run(
      m.id, m.title, m.overview, m.poster_path, m.backdrop_path, m.release_date,
      m.runtime, m.vote_average, m.vote_count, m.genres, m.languages,
      m.is_premiere, m.is_recommended, m.is_upcoming, m.rent_price, m.buy_price, m.trailer_url
    );
  });

  // 3. Seed Cast Members
  const insertCast = db.prepare(`
    INSERT INTO cast_members (id, movie_id, original_name, character, profile_path, order_index)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const castData = [
    // Oppenheimer
    { id: 'c-101', movie_id: '872585', original_name: 'Cillian Murphy', character: 'J. Robert Oppenheimer', profile_path: '/3Dsqz9Z54U2dF24qfA3l2b6e1jK.jpg', order_index: 1 },
    { id: 'c-102', movie_id: '872585', original_name: 'Emily Blunt', character: 'Katherine Oppenheimer', profile_path: '/nPJXaRMVUvgmn2z8489uauBTcQ7.jpg', order_index: 2 },
    { id: 'c-103', movie_id: '872585', original_name: 'Matt Damon', character: 'Leslie Groves', profile_path: '/elzaMmFLazviYG4753gR0aR3j1N.jpg', order_index: 3 },
    { id: 'c-104', movie_id: '872585', original_name: 'Robert Downey Jr.', character: 'Lewis Strauss', profile_path: '/5qHNjhtjMD4YWH3vi0lZ29thRiY.jpg', order_index: 4 },
    { id: 'c-105', movie_id: '872585', original_name: 'Florence Pugh', character: 'Jean Tatlock', profile_path: '/3v8c5oNlB5q4KxQeDkP4oW5sH9x.jpg', order_index: 5 },

    // Elemental
    { id: 'c-201', movie_id: '976573', original_name: 'Leah Lewis', character: 'Ember Lumen (voice)', profile_path: '/3k2W1R8qV5hL6mP4nZ7yX9wB8vA.jpg', order_index: 1 },
    { id: 'c-202', movie_id: '976573', original_name: 'Mamoudou Athie', character: 'Wade Ripple (voice)', profile_path: '/4bL9qR1vT8wX3mK6pZ5yN7jH2vC.jpg', order_index: 2 },
    { id: 'c-203', movie_id: '976573', original_name: 'Ronnie del Carmen', character: 'Bernie Lumen (voice)', profile_path: '/7vB1xM4wT9pL3kQ6nY8jR2sH5vK.jpg', order_index: 3 },

    // Dune 2
    { id: 'c-301', movie_id: '693134', original_name: 'Timothée Chalamet', character: 'Paul Atreides', profile_path: '/BE2sdjpgsa2rNTFa66f7upkaOP.jpg', order_index: 1 },
    { id: 'c-302', movie_id: '693134', original_name: 'Zendaya', character: 'Chani', profile_path: '/r2QfV4M6c09xQ8V5aQ7YwT7vW.jpg', order_index: 2 },
    { id: 'c-303', movie_id: '693134', original_name: 'Rebecca Ferguson', character: 'Lady Jessica', profile_path: '/6NRiXkQvQvYnZc6c6i5k4b7p7f.jpg', order_index: 3 },
    { id: 'c-304', movie_id: '693134', original_name: 'Javier Bardem', character: 'Stilgar', profile_path: '/1a2b3c4d5e6f7g8h9i0j.jpg', order_index: 4 }
  ];

  castData.forEach(c => {
    insertCast.run(c.id, c.movie_id, c.original_name, c.character, c.profile_path, c.order_index);
  });

  // 4. Seed Theaters across cities
  const insertTheater = db.prepare(`
    INSERT INTO theaters (id, name, city, address, screens_count)
    VALUES (?, ?, ?, ?, ?)
  `);

  const theaters = [
    // Mumbai
    { id: 'th-mum-01', name: 'PVR INOX: Phoenix Palladium', city: 'Mumbai', address: '462, Senapati Bapat Marg, Lower Parel', screens_count: 5 },
    { id: 'th-mum-02', name: 'Cinépolis: Viviana Mall', city: 'Mumbai', address: 'Eastern Express Hwy, Laxmi Nagar, Thane', screens_count: 4 },
    { id: 'th-mum-03', name: 'Miraj Cinemas: Wadala IMAX', city: 'Mumbai', address: 'Bhakti Park, Wadala East', screens_count: 3 },

    // Delhi-NCR
    { id: 'th-del-01', name: 'PVR Director\'s Cut: Ambience Mall', city: 'Delhi-NCR', address: 'Nelson Mandela Marg, Vasant Kunj', screens_count: 4 },
    { id: 'th-del-02', name: 'INOX: Nehru Place', city: 'Delhi-NCR', address: 'Eros Corporate Tower, Nehru Place', screens_count: 3 },

    // Bengaluru
    { id: 'th-blr-01', name: 'PVR: Forum Mall Koramangala', city: 'Bengaluru', address: 'Hosur Rd, Chikku Lakshmaiah Layout', screens_count: 6 },
    { id: 'th-blr-02', name: 'Cinépolis: Orion Mall IMAX', city: 'Bengaluru', address: 'Dr Rajkumar Rd, Rajajinagar', screens_count: 5 },
    { id: 'th-blr-03', name: 'PVR: Vega City Bannerghatta', city: 'Bengaluru', address: 'Srinivas Industrial Estate, Bannerghatta', screens_count: 4 },

    // Hyderabad
    { id: 'th-hyd-01', name: 'Prasad\'s Multiplex & Large Screen', city: 'Hyderabad', address: 'NTR Gardens, Khairatabad', screens_count: 5 },
    { id: 'th-hyd-02', name: 'AMB Cinemas: Gachibowli', city: 'Hyderabad', address: 'Sarath City Capital Mall, Kondapur', screens_count: 7 },

    // Chennai
    { id: 'th-chn-01', name: 'SPI: Sathyam Cinemas', city: 'Chennai', address: '8, Thiru-Vi-Ka Road, Royapettah', screens_count: 6 },
    { id: 'th-chn-02', name: 'PVR: Grand Galada Mall', city: 'Chennai', address: 'GST Road, Pallavaram', screens_count: 4 },

    // Kolkata
    { id: 'th-kol-01', name: 'INOX: South City Mall', city: 'Kolkata', address: '375, Prince Anwar Shah Rd', screens_count: 5 },

    // Pune
    { id: 'th-pun-01', name: 'Cinépolis: Seasons Mall Magarpatta', city: 'Pune', address: 'Hadapsar, Magarpatta City', screens_count: 6 }
  ];

  theaters.forEach(t => {
    insertTheater.run(t.id, t.name, t.city, t.address, t.screens_count);
  });

  // 5. Seed Screens for each theater
  const insertScreen = db.prepare(`
    INSERT INTO screens (id, theater_id, name, total_seats, rows_count, cols_count)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  theaters.forEach(t => {
    insertScreen.run(`scr-${t.id}-1`, t.id, 'Screen 1 (Dolby Atmos)', 72, 6, 12);
    insertScreen.run(`scr-${t.id}-2`, t.id, 'Screen 2 (IMAX 3D Laser)', 72, 6, 12);
  });

  // 6. Seed Shows for today and upcoming dates
  const insertShow = db.prepare(`
    INSERT INTO shows (id, movie_id, theater_id, screen_id, show_date, show_time, format, price_vip, price_premium, price_classic)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const todayStr = new Date().toISOString().split('T')[0];
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];

  const times = ['10:15 AM', '01:30 PM', '04:45 PM', '07:30 PM', '10:30 PM'];
  let showCounter = 1;

  theaters.forEach(t => {
    movies.slice(0, 4).forEach((m, mIdx) => {
      [todayStr, tomorrowStr].forEach(date => {
        // 2 shows per movie per date per theater
        const timeSlot1 = times[mIdx % times.length];
        const timeSlot2 = times[(mIdx + 2) % times.length];

        insertShow.run(
          `shw-${showCounter++}`,
          m.id,
          t.id,
          `scr-${t.id}-1`,
          date,
          timeSlot1,
          '2D',
          450,
          280,
          190
        );

        insertShow.run(
          `shw-${showCounter++}`,
          m.id,
          t.id,
          `scr-${t.id}-2`,
          date,
          timeSlot2,
          'IMAX 3D',
          550,
          360,
          250
        );
      });
    });
  });

  // 7. Seed sample bookings for the first show to demonstrate already reserved seats!
  const insertBooking = db.prepare(`
    INSERT INTO bookings (
      id, booking_reference, user_id, show_id, seat_numbers, total_amount, convenience_fee, payment_status, booking_status, qr_code, user_email, user_phone
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertBooking.run(
    'bkg-1001',
    'CP-789234',
    'usr-demo-01',
    'shw-1',
    JSON.stringify(['B4', 'B5']),
    602.50,
    42.50,
    'PAID',
    'CONFIRMED',
    'https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=CINEPASS-CP-789234',
    'demo@cinepass.com',
    '+91 9876543210'
  );

  // 8. Seed Events & Plays
  const insertEvent = db.prepare(`
    INSERT INTO events (id, title, category, description, image_url, event_date, venue, city, price)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const events = [
    {
      id: 'evt-01',
      title: 'Mughal-E-Azam: The Grand Musical',
      category: 'Theatre & Plays',
      description: 'The monumental broadway-style musical extravaganza directed by Feroz Abbas Khan featuring live classical singing and Kathak choreography.',
      image_url: 'https://assets-in.bmscdn.com/discovery-catalog/collections/tr:w-800,h-800:l-text,ie-MTI1KyBFdmVudHM%3D,co-FFFFFF,ff-Roboto,fs-64,lx-48,ly-320,tg-b,pa-8_0_0_0,l-end:w-300/theatre-shows-collection-202211140440.png',
      event_date: 'This Weekend',
      venue: 'Jamshed Bhabha Theatre, NCPA',
      city: 'Mumbai',
      price: 1200
    },
    {
      id: 'evt-02',
      title: 'Zakir Khan Live - Tathastu Special',
      category: 'Stand-up Comedy',
      description: 'Catch the Sakht Launda live on stage with brand-new stories, poignant reflections, and uncontrollable laughter.',
      image_url: 'https://assets-in.bmscdn.com/discovery-catalog/collections/tr:w-800,h-800:l-text,ie-MTkwKyBFdmVudHM%3D,co-FFFFFF,ff-Roboto,fs-64,lx-48,ly-320,tg-b,pa-8_0_0_0,l-end:w-300/comedy-shows-collection-202211140440.png',
      event_date: 'Next Saturday, 7:00 PM',
      venue: 'Sirifort Auditorium',
      city: 'Delhi-NCR',
      price: 999
    },
    {
      id: 'evt-03',
      title: 'Sunburn Arena ft. Alan Walker',
      category: 'Music Shows',
      description: 'Experience electric festival anthems, stadium bass, and dazzling visual lasers with the world-renowned electronic music icon.',
      image_url: 'https://assets-in.bmscdn.com/discovery-catalog/collections/tr:w-800,h-800:l-text,ie-MTIwKyBFdmVudHM%3D,co-FFFFFF,ff-Roboto,fs-64,lx-48,ly-320,tg-b,pa-8_0_0_0,l-end:w-300/music-shows-collection-202211140440.png',
      event_date: 'Dec 15, 2026',
      venue: 'Manpho Convention Centre',
      city: 'Bengaluru',
      price: 1499
    },
    {
      id: 'evt-04',
      title: 'Pottery & Ceramic Wheel Workshop',
      category: 'Workshops',
      description: 'Get your hands muddy! Master wheel-throwing, clay sculpting, and glaze application under master ceramic artisans.',
      image_url: 'https://assets-in.bmscdn.com/discovery-catalog/collections/tr:w-800,h-800:l-text,ie-MTEwKyBFdmVudHM%3D,co-FFFFFF,ff-Roboto,fs-64,lx-48,ly-320,tg-b,pa-8_0_0_0,l-end:w-300/workshop-and-more-web-collection-202211140440.png',
      event_date: 'Every Sunday',
      venue: 'The Clay Station Studio',
      city: 'Bengaluru',
      price: 1100
    },
    {
      id: 'evt-05',
      title: 'Junior Robotics & Space Science Camp',
      category: 'Kids Zone',
      description: 'Hands-on experiential learning building Mars rovers, water rockets, and sensor robots for young innovators aged 7 to 14.',
      image_url: 'https://assets-in.bmscdn.com/discovery-catalog/collections/tr:w-800,h-800:l-text,ie-MTArIEV2ZW50cw%3D%3D,co-FFFFFF,ff-Roboto,fs-64,lx-48,ly-320,tg-b,pa-8_0_0_0,l-end:w-300/kids-zone-collection-202211140440.png',
      event_date: 'Upcoming Weekend',
      venue: 'Nehru Science Centre',
      city: 'Mumbai',
      price: 750
    }
  ];

  events.forEach(e => {
    insertEvent.run(e.id, e.title, e.category, e.description, e.image_url, e.event_date, e.venue, e.city, e.price);
  });

  // 9. Seed Reviews
  const insertReview = db.prepare(`
    INSERT INTO reviews (id, movie_id, user_name, rating, comment)
    VALUES (?, ?, ?, ?, ?)
  `);

  insertReview.run('rev-01', '872585', 'Vikram S.', 9.5, 'Christopher Nolan at his pinnacle. Cillian Murphy gave the performance of a lifetime. The audio design in IMAX is breathtaking.');
  insertReview.run('rev-02', '872585', 'Ananya Roy', 9.0, 'Intense psychological masterpiece. Ludwig Göransson’s score keeps your heart racing throughout the entire 3 hours.');
  insertReview.run('rev-03', '976573', 'Rohan Mehta', 8.5, 'Pixar returns to heartfelt emotional magic. Gorgeous animation and lovely world-building of Element City!');
  insertReview.run('rev-04', '693134', 'Kavita Sharma', 9.8, 'The greatest cinematic sci-fi experience since Blade Runner 2049. Denis Villeneuve delivered pure grandeur.');

  console.log('[Seed] Database successfully seeded with comprehensive entertainment dataset!');
}
