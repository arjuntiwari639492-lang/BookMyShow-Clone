import app from './app.js';
import { env } from './config/env.js';
import { initializeDatabase } from './config/db.js';
import { seedDatabase } from './services/seedService.js';
import { startTmdbSync } from './services/tmdbService.js';
import { ensureUpcomingSchedules } from './services/schedulerService.js';

// Initialize and seed database
initializeDatabase();
seedDatabase();
ensureUpcomingSchedules();
startTmdbSync();

const server = app.listen(env.PORT, () => {
  console.log(`====================================================`);
  console.log(`🚀 CinePass Backend running at: http://localhost:${env.PORT}`);
  console.log(`📡 Health Check: http://localhost:${env.PORT}/api/health`);
  console.log(`🎬 API Endpoints: http://localhost:${env.PORT}/api/movies`);
  console.log(`====================================================`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received. Closing HTTP server...');
  server.close(() => {
    console.log('HTTP server closed.');
    process.exit(0);
  });
});
