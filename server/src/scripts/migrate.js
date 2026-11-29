import { db, initializeDatabase } from '../config/db.js';

console.log('[Migration] Starting safe incremental database migration...');

// Initialize/verify schema
initializeDatabase();

// Backfill existing bookings into payments table if missing
const existingBookings = db.prepare('SELECT id, total_amount, payment_status, created_at FROM bookings').all();
let backfilledPayments = 0;

const checkPayment = db.prepare('SELECT id FROM payments WHERE booking_id = ?');
const insertPayment = db.prepare(`
  INSERT INTO payments (id, booking_id, amount, currency, payment_method, transaction_reference, status, created_at)
  VALUES (?, ?, ?, 'INR', 'Online Gateway', ?, ?, ?)
`);

for (const b of existingBookings) {
  const payment = checkPayment.get(b.id);
  if (!payment) {
    const payId = `pay-${b.id}`;
    const txRef = `TXN-${Math.floor(10000000 + Math.random() * 90000000)}`;
    const status = b.payment_status === 'PAID' ? 'SUCCESS' : 'PENDING';
    insertPayment.run(payId, b.id, b.total_amount, txRef, status, b.created_at);
    backfilledPayments++;
  }
}

console.log(`[Migration] Backfilled ${backfilledPayments} payment records for historical bookings.`);
console.log('[Migration] Migration successfully completed.');
