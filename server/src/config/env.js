import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const env = {
  PORT: process.env.PORT || 5001,
  NODE_ENV: process.env.NODE_ENV || 'development',
  JWT_SECRET: process.env.JWT_SECRET || 'cinepass_default_secret_key_change_in_prod',
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  DB_PATH: process.env.DB_PATH || path.resolve(__dirname, '../../data/cinepass.db'),
  TMDB_ACCESS_TOKEN: process.env.TMDB_ACCESS_TOKEN || 'eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiI5MDhkZmM1NTU4NjhhMzgyZDYyYTFmMTlkZTQyNjc3YiIsIm5iZiI6MTc5NDY4MTI2My44MDYwMDAyLCJzdWIiOiI2YWY4YTlhZmMwYjE5NjY1NzYzMjliMGMiLCJzY29wZXMiOlsiYXBpX3JlYWQiXSwidmVyc2lvbiI6MX0.AJkVYrfaUxSnIWGvZw_Bny1MgXZ1cn0SUeCp58BMy3E',
  TMDB_API_KEY: process.env.TMDB_API_KEY || '908dfc555868a382d62a1f19de42677b',
  SCHEDULER: {
    OPENING_TIME: process.env.SCHEDULER_OPENING_TIME || '09:00',
    CLOSING_TIME: process.env.SCHEDULER_CLOSING_TIME || '23:30',
    DEFAULT_DURATION: parseInt(process.env.SCHEDULER_DEFAULT_DURATION || '120', 10),
    INTERMISSION_MINUTES: parseInt(process.env.SCHEDULER_INTERMISSION_MINUTES || '15', 10),
    CLEANING_BUFFER: parseInt(process.env.SCHEDULER_CLEANING_BUFFER || '20', 10),
    SLOT_STEP_MINUTES: parseInt(process.env.SCHEDULER_SLOT_STEP_MINUTES || '15', 10),
    AUTO_DAYS: parseInt(process.env.SCHEDULER_AUTO_DAYS || '7', 10),
    MAX_ADVANCE_DAYS: parseInt(process.env.SCHEDULER_MAX_ADVANCE_DAYS || '6', 10),
    SEED: process.env.SCHEDULER_SEED || null,
  },
};
