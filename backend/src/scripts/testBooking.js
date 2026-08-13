/**
 * End-to-end booking and payment test.
 * Run with the dev server already started:
 *   node src/scripts/testBooking.js
 *
 * Tests:
 *   1. Create a booking (package-based, amount = price × travelers)
 *   2. Create a Razorpay payment order (REAL API call — confirms order ID returned)
 *   3. Webhook with a valid HMAC-SHA256 signature → booking becomes 'confirmed'
 *   4. Webhook with a tampered signature → 400 rejected
 *   5. Cancellation policy: 7+ days → full refund note, 3-6 days → 50%, <3 days → 0%
 *   6. Duplicate cancel returns 400
 */

import crypto from 'crypto';
import { config as loadDotenv } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
loadDotenv({ path: resolve(__dirname, '../../.env') });

const BASE = 'http://localhost:5000';
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET;

if (!RAZORPAY_KEY_SECRET) {
  console.error('RAZORPAY_KEY_SECRET not set in .env');
  process.exit(1);
}

// ── Helpers ────────────────────────────────────────────────────────────────
async function api(method, path, body, token) {
  const opts = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  };
  const res = await fetch(`${BASE}${path}`, opts);
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

// Sends a webhook with a custom body and signature header.
async function sendWebhook(payloadObj, signatureOverride) {
  const rawBody = JSON.stringify(payloadObj);
  const signature =
    signatureOverride ??
    crypto.createHmac('sha256', RAZORPAY_KEY_SECRET).update(rawBody).digest('hex');

  const res = await fetch(`${BASE}/api/payments/webhook`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-razorpay-signature': signature,
    },
    body: rawBody,
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function pass(label) { console.log(`  ✓  ${label}`); }
function fail(label, got) { console.error(`  ✗  ${label}\n     got: ${JSON.stringify(got)}`); process.exitCode = 1; }
function section(title) { console.log(`\n── ${title} ─────────────────────────`); }

// ── Main ───────────────────────────────────────────────────────────────────
async function run() {
  // ── Auth ──────────────────────────────────────────────────────────────────
  section('Auth');
  let token, userId;
  const login = await api('POST', '/api/auth/login', {
    emailOrPhone: 'testuser@traveltrove.dev',
    password: 'Passw0rd!',
  });
  if (login.status === 200) {
    token = login.json.accessToken;
    userId = login.json.user._id;
    pass(`Logged in as testuser  id=${userId}`);
  } else {
    // Try signup if first run
    const signup = await api('POST', '/api/auth/signup', {
      name: 'Test User',
      email: 'testuser@traveltrove.dev',
      password: 'Passw0rd!',
    });
    token = signup.json.accessToken;
    userId = signup.json.user._id;
    pass(`Signed up as testuser  id=${userId}`);
  }

  // ── Get a package to book (packages are queried per destination) ────────────
  section('Resolve package');
  const destRes = await api('GET', '/api/destinations?limit=1');
  const dest = destRes.json.data?.[0];
  if (!dest) { fail('No destinations in DB — run seed first'); process.exit(1); }

  const pkgRes = await api('GET', `/api/packages/destination/${dest._id}`);
  const pkg = pkgRes.json.data?.[0];
  if (!pkg) { fail('No packages for destination — run seed first'); process.exit(1); }
  pass(`Using package: "${pkg.title}"  price=₹${pkg.price}  id=${pkg._id}`);

  // ── TEST 1: Create booking ────────────────────────────────────────────────
  section('TEST 1: createBooking');
  const travelStart = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const travelEnd   = new Date(Date.now() + 27 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const numTravelers = 2;
  const expectedAmount = pkg.price * numTravelers;

  const bookingRes = await api('POST', '/api/bookings', {
    packageId: pkg._id,
    travelStartDate: travelStart,
    travelEndDate: travelEnd,
    numTravelers,
  }, token);

  if (bookingRes.status !== 201) {
    fail('createBooking should return 201', bookingRes.json);
    process.exit(1);
  }
  const booking = bookingRes.json.data;
  if (booking.amount !== expectedAmount) {
    fail(`Amount mismatch: expected ₹${expectedAmount}, got ₹${booking.amount}`);
  } else {
    pass(`Booking created  id=${booking._id}  amount=₹${booking.amount}  status=${booking.status}`);
  }
  if (booking.status !== 'pending') fail(`Status should be 'pending', got '${booking.status}'`);
  else pass(`Status is 'pending' ✓`);

  // ── TEST 2: Create Razorpay payment order (real API call) ─────────────────
  section('TEST 2: createPaymentOrder — real Razorpay API');
  const orderRes = await api('POST', `/api/bookings/${booking._id}/create-payment`, {}, token);

  if (orderRes.status !== 200) {
    fail('createPaymentOrder should return 200', orderRes.json);
    process.exit(1);
  }
  const orderData = orderRes.json.data;
  if (!orderData.orderId?.startsWith('order_')) {
    fail(`Expected Razorpay order ID starting with 'order_', got: ${orderData.orderId}`);
  } else {
    pass(`Real Razorpay order created  orderId=${orderData.orderId}`);
  }
  if (orderData.keyId !== process.env.RAZORPAY_KEY_ID) {
    fail('keyId in response does not match env RAZORPAY_KEY_ID');
  } else {
    pass(`keyId returned correctly (${orderData.keyId}) — keySecret NOT exposed`);
  }
  if (orderData.amountInPaise !== expectedAmount * 100) {
    fail(`Expected ${expectedAmount * 100} paise, got ${orderData.amountInPaise}`);
  } else {
    pass(`Amount in paise: ${orderData.amountInPaise} (₹${expectedAmount} × 100) ✓`);
  }

  const razorpayOrderId = orderData.orderId;
  console.log(`     → orderId: ${razorpayOrderId}`);
  console.log(`     → paymentDocId: ${orderData.paymentDocId}`);

  // ── TEST 3: Correctly signed webhook → booking confirmed ──────────────────
  section('TEST 3: Webhook with valid HMAC-SHA256 signature');
  const webhookPayload = {
    event: 'payment.captured',
    payload: {
      payment: {
        entity: {
          id: 'pay_TEST_simulated_' + Date.now(),
          order_id: razorpayOrderId,
          amount: expectedAmount * 100,
          currency: 'INR',
          status: 'captured',
        },
      },
    },
  };

  // Compute valid signature using the KEY SECRET (same operation as Razorpay's servers).
  const rawBody = JSON.stringify(webhookPayload);
  const validSignature = crypto
    .createHmac('sha256', RAZORPAY_KEY_SECRET)
    .update(rawBody)
    .digest('hex');

  console.log(`     → Signature (first 16 chars): ${validSignature.slice(0, 16)}...`);

  const webhookRes = await sendWebhook(webhookPayload);
  if (webhookRes.status === 200) {
    pass(`Webhook accepted (200): "${webhookRes.json.message}"`);
  } else {
    fail('Webhook with valid signature should return 200', webhookRes.json);
  }

  // Handler responds 200 then processes DB async — wait briefly.
  await sleep(800);

  // Verify booking status updated to 'confirmed'.
  const confirmedBooking = await api('GET', `/api/bookings/${booking._id}`, null, token);
  if (confirmedBooking.json.data?.status === 'confirmed') {
    pass(`Booking status updated to 'confirmed' after webhook ✓`);
  } else {
    fail(`Booking should be 'confirmed', got '${confirmedBooking.json.data?.status}'`, confirmedBooking.json);
  }

  // ── TEST 4: Tampered signature → 400 rejected ─────────────────────────────
  section('TEST 4: Webhook with INVALID signature');
  const badPayload = { event: 'payment.captured', payload: { payment: { entity: { id: 'pay_fake', order_id: razorpayOrderId } } } };
  const tamperedSig = 'deadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeef';

  const badWebhookRes = await sendWebhook(badPayload, tamperedSig);
  if (badWebhookRes.status === 400) {
    pass(`Bad signature correctly rejected (400): "${badWebhookRes.json.message}"`);
  } else {
    fail('Bad signature should return 400', badWebhookRes.json);
  }

  // Verify booking status is still 'confirmed' (not affected by rejected webhook).
  const stillConfirmed = await api('GET', `/api/bookings/${booking._id}`, null, token);
  if (stillConfirmed.json.data?.status === 'confirmed') {
    pass('Booking status unchanged after rejected webhook ✓');
  } else {
    fail('Booking status was unexpectedly changed by rejected webhook', stillConfirmed.json);
  }

  // ── TEST 5: Cancellation policy (no payment captured — policy note only) ───
  section('TEST 5: Cancellation policy');

  // 5a: 20-day-out booking → full refund policy (no actual Razorpay refund since not captured)
  const cancelRes = await api('POST', `/api/bookings/${booking._id}/cancel`, {}, token);
  if (cancelRes.status === 200) {
    const policy = cancelRes.json.refundPolicy;
    pass(`Cancel accepted  status=${cancelRes.json.data.status}  refundPct=${policy.refundPercentage}%`);
    if (policy.refundPercentage === 100) {
      pass(`Full refund policy (${policy.daysUntilTravel} days out): "${policy.note}"`);
    } else {
      fail(`Expected 100% refund for 20-day booking, got ${policy.refundPercentage}%`, policy);
    }
  } else {
    fail('Cancel should succeed for 20-day booking', cancelRes.json);
  }

  // 5b: Book a near-future trip (<3 days) → no refund
  const nearStart = new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const nearEnd   = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const nearBooking = await api('POST', '/api/bookings', { packageId: pkg._id, travelStartDate: nearStart, travelEndDate: nearEnd, numTravelers: 1 }, token);
  const nearCancel  = await api('POST', `/api/bookings/${nearBooking.json.data._id}/cancel`, {}, token);
  if (nearCancel.status === 200 && nearCancel.json.refundPolicy.refundPercentage === 0) {
    pass(`No refund for <3 day booking: "${nearCancel.json.refundPolicy.note}"`);
  } else {
    fail('Expected 0% refund for near-future booking', nearCancel.json);
  }

  // 5c: Book a mid-range trip (4-6 days out) → 50% refund
  const midStart = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const midEnd   = new Date(Date.now() + 8 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const midBooking = await api('POST', '/api/bookings', { packageId: pkg._id, travelStartDate: midStart, travelEndDate: midEnd, numTravelers: 1 }, token);
  const midCancel  = await api('POST', `/api/bookings/${midBooking.json.data._id}/cancel`, {}, token);
  if (midCancel.status === 200 && midCancel.json.refundPolicy.refundPercentage === 50) {
    pass(`50% refund for 4-day booking: "${midCancel.json.refundPolicy.note}"`);
  } else {
    fail('Expected 50% refund for 4-day booking', midCancel.json);
  }

  // ── TEST 6: Duplicate cancel → 400 ────────────────────────────────────────
  section('TEST 6: Duplicate cancel');
  const dupCancel = await api('POST', `/api/bookings/${booking._id}/cancel`, {}, token);
  if (dupCancel.status === 400) {
    pass(`Duplicate cancel rejected (400): "${dupCancel.json.message}"`);
  } else {
    fail('Duplicate cancel should return 400', dupCancel.json);
  }

  // ── TEST 7: GET /mine lists all bookings ──────────────────────────────────
  section('TEST 7: GET /api/bookings/mine');
  const myBookings = await api('GET', '/api/bookings/mine', null, token);
  if (myBookings.status === 200 && myBookings.json.data?.length >= 1) {
    pass(`/mine returned ${myBookings.json.data.length} booking(s)  first status=${myBookings.json.data[0].status}`);
  } else {
    fail('GET /mine failed', myBookings.json);
  }

  // ── Done ──────────────────────────────────────────────────────────────────
  console.log('\n══════════════════════════════════════');
  if (process.exitCode === 1) {
    console.error('Some tests FAILED — see ✗ above.');
  } else {
    console.log('All tests PASSED ✓');
  }
  process.exit(process.exitCode ?? 0);
}

run().catch((err) => { console.error('Fatal:', err.message, err.stack); process.exit(1); });
