/**
 * Webhook verification test.
 *
 * Tests three things:
 *   (a) Valid HMAC-signed payload → 200 + DB updated
 *   (b) payment.captured event → Booking confirmed, Payment captured
 *   (c) Tampered payload → 400 rejected
 *
 * Run: node src/scripts/test-webhook.mjs
 * Requires: backend running on localhost:5000
 */

import crypto from 'crypto';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const WEBHOOK_URL = 'http://localhost:5000/api/payments/webhook';
const WEBHOOK_SECRET = process.env.RAZORPAY_KEY_SECRET;

// ── Minimal model definitions ──────────────────────────────────────────────
const paymentSchema = new mongoose.Schema({
  bookingId: mongoose.Schema.Types.ObjectId,
  userId: mongoose.Schema.Types.ObjectId,
  provider: String,
  providerOrderId: String,
  providerPaymentId: String,
  amount: Number,
  currency: String,
  status: String,
  rawWebhookPayload: mongoose.Schema.Types.Mixed,
}, { timestamps: true });

const bookingSchema = new mongoose.Schema({
  userId: mongoose.Schema.Types.ObjectId,
  amount: Number,
  currency: String,
  status: String,
}, { timestamps: true });

const Payment = mongoose.model('Payment', paymentSchema);
const Booking = mongoose.model('Booking', bookingSchema);

// ── Helpers ────────────────────────────────────────────────────────────────

const sign = (bodyStr) =>
  crypto.createHmac('sha256', WEBHOOK_SECRET).update(bodyStr).digest('hex');

const postWebhook = async (bodyStr, signature) => {
  const res = await fetch(WEBHOOK_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-razorpay-signature': signature,
    },
    body: bodyStr,
  });
  return { status: res.status, body: await res.json().catch(() => ({})) };
};

const PASS = (msg) => console.log(`  ✓ PASS — ${msg}`);
const FAIL = (msg) => { console.log(`  ✗ FAIL — ${msg}`); process.exitCode = 1; };

// ── Main ───────────────────────────────────────────────────────────────────

await mongoose.connect(process.env.MONGO_URI);
console.log('Connected to MongoDB\n');

// Create a realistic test Booking + Payment in the DB.
const testOrderId = `order_test_${Date.now()}`;
const testPaymentId = `pay_test_${Date.now()}`;

const booking = await Booking.create({
  userId: new mongoose.Types.ObjectId(),
  amount: 5000,
  currency: 'INR',
  status: 'pending',
});

const payment = await Payment.create({
  bookingId: booking._id,
  userId: booking.userId,
  provider: 'razorpay',
  providerOrderId: testOrderId,
  amount: 5000,
  currency: 'INR',
  status: 'created',
});

console.log(`Created test booking: ${booking._id}`);
console.log(`Created test payment: ${payment._id}  orderId=${testOrderId}\n`);

// ── TEST A: Valid signature → 200 ──────────────────────────────────────────
console.log('=== TEST A: Valid signature ===');

const capturePayload = JSON.stringify({
  event: 'payment.captured',
  payload: {
    payment: {
      entity: {
        id: testPaymentId,
        order_id: testOrderId,
        amount: 500000,
        currency: 'INR',
        status: 'captured',
      },
    },
  },
});

const validSig = sign(capturePayload);
const respA = await postWebhook(capturePayload, validSig);

if (respA.status === 200) {
  PASS(`Status 200. Body: ${JSON.stringify(respA.body)}`);
} else {
  FAIL(`Expected 200, got ${respA.status}. Body: ${JSON.stringify(respA.body)}`);
}

// ── TEST B: DB updated after payment.captured ─────────────────────────────
console.log('\n=== TEST B: DB updated (payment.captured) ===');

// Webhook processes async after sending 200 — give it a moment.
await new Promise((r) => setTimeout(r, 800));

const updatedPayment = await Payment.findById(payment._id);
const updatedBooking = await Booking.findById(booking._id);

if (updatedPayment.status === 'captured') {
  PASS(`Payment.status = '${updatedPayment.status}'`);
} else {
  FAIL(`Payment.status = '${updatedPayment.status}' (expected 'captured')`);
}

if (updatedBooking.status === 'confirmed') {
  PASS(`Booking.status = '${updatedBooking.status}'`);
} else {
  FAIL(`Booking.status = '${updatedBooking.status}' (expected 'confirmed')`);
}

if (updatedPayment.providerPaymentId === testPaymentId) {
  PASS(`Payment.providerPaymentId = '${updatedPayment.providerPaymentId}'`);
} else {
  FAIL(`Payment.providerPaymentId = '${updatedPayment.providerPaymentId}'`);
}

// ── TEST C: Tampered signature → 400 ──────────────────────────────────────
console.log('\n=== TEST C: Tampered signature rejected ===');

const tamperedSig = validSig.slice(0, -4) + 'dead';
const respC = await postWebhook(capturePayload, tamperedSig);

if (respC.status === 400) {
  PASS(`Status 400 as expected. Body: ${JSON.stringify(respC.body)}`);
} else {
  FAIL(`Expected 400, got ${respC.status}. Body: ${JSON.stringify(respC.body)}`);
}

// Confirm DB was NOT updated by the tampered request (booking should still be 'confirmed' from test B, not reset)
const afterTamper = await Booking.findById(booking._id);
if (afterTamper.status === 'confirmed') {
  PASS(`Booking status unchanged after tampered request: '${afterTamper.status}'`);
} else {
  FAIL(`Booking status changed unexpectedly to: '${afterTamper.status}'`);
}

// ── Cleanup ────────────────────────────────────────────────────────────────
await Payment.deleteOne({ _id: payment._id });
await Booking.deleteOne({ _id: booking._id });
console.log('\nTest docs cleaned up.');

await mongoose.disconnect();
console.log('\nDone.');
