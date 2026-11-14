import { initializeDatabase } from '../config/db.js';
import { seedDatabase } from '../services/seedService.js';

console.log('[Script] Starting database initialization and seed...');
initializeDatabase();
seedDatabase();
console.log('[Script] Seed process finished.');
process.exit(0);
