import { validationResult } from 'express-validator';
import Booking from '../models/Booking.js';
import Payment from '../models/Payment.js';
import Package from '../models/Package.js';
import Itinerary from '../models/Itinerary.js';
import Destination from '../models/Destination.js';
import {
  isBeforeToday,
  isEndBeforeStart,
  isValidId,
  sendValidationError,
} from '../utils/helpers.js';
import config from '../config/index.js';
import {
  createOrder,
  verifyWebhookSignature,
  createRefund,
} from '../services/razorpayService.js';

// ── Helpers ────────────────────────────────────────────────────────────────

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const daysFromNow = (date) =>
  Math.floor((new Date(date) - Date.now()) / MS_PER_DAY);

// ── POST /api/bookings ─────────────────────────────────────────────────────
export const createBooking = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return sendValidationError(res, errors);

  const {
    packageId,
    itineraryId,
    destinationId,
    travelStartDate,
    travelEndDate,
    numTravelers = 1,
  } = req.body;

  if (isBeforeToday(travelStartDate)) {
    return res.status(422).json({ message: 'Trip start date cannot be before today.' });
  }
  if (isEndBeforeStart(travelStartDate, travelEndDate)) {
    return res.status(422).json({ message: 'Trip end date cannot be before the start date.' });
  }

  if (!packageId && !itineraryId) {
    return res.status(400).json({ message: 'Either packageId or itineraryId is required.' });
  }

  let amount = 0;

  if (packageId) {
    const pkg = await Package.findById(packageId);
    if (!pkg) return res.status(404).json({ message: 'Package not found.' });
    amount = pkg.price * numTravelers;
  } else {
    const itin = await Itinerary.findById(itineraryId);
    if (!itin) return res.status(404).json({ message: 'Itinerary not found.' });
    if (!itin.isPublic && itin.ownerId.toString() !== req.user.sub) {
      return res.status(403).json({ message: 'Cannot book a private itinerary you do not own.' });
    }

    const activityTotal = itin.days.reduce(
      (sum, day) => sum + day.activities.reduce((s, a) => s + (a.cost || 0), 0),
      0
    );
    amount = activityTotal * numTravelers;

    // Fallback: destination's avgBudgetPerDay × duration if no activity costs exist.
    if (amount === 0 && destinationId && travelStartDate && travelEndDate) {
      const dest = await Destination.findById(destinationId);
      if (dest?.avgBudgetPerDay) {
        const tripDays =
          Math.max(1, Math.ceil((new Date(travelEndDate) - new Date(travelStartDate)) / MS_PER_DAY));
        amount = dest.avgBudgetPerDay * tripDays * numTravelers;
      }
    }

    if (amount === 0) {
      return res.status(400).json({
        message:
          'Cannot compute booking amount — itinerary has no activity costs and no destination avgBudgetPerDay is available. Set activity costs or link a destination.',
      });
    }
  }

  const booking = await Booking.create({
    userId: req.user.sub,
    packageId: packageId || null,
    itineraryId: itineraryId || null,
    destinationId: destinationId || null,
    travelStartDate,
    travelEndDate,
    numTravelers,
    amount,
    currency: 'INR',
    status: 'pending',
  });

  return res.status(201).json({ data: booking });
};

// ── POST /api/bookings/:id/create-payment ──────────────────────────────────
export const createPaymentOrder = async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: 'Booking not found.' });
  const booking = await Booking.findById(req.params.id);
  if (!booking) return res.status(404).json({ message: 'Booking not found.' });
  if (booking.userId.toString() !== req.user.sub)
    return res.status(403).json({ message: 'Not authorized.' });
  if (booking.status !== 'pending')
    return res.status(400).json({ message: `Booking is already ${booking.status}.` });

  const order = await createOrder(
    booking.amount,
    booking.currency,
    `bkg_${booking._id}`
  );

  const payment = await Payment.create({
    bookingId: booking._id,
    userId: req.user.sub,
    provider: 'razorpay',
    providerOrderId: order.id,
    amount: booking.amount,
    currency: booking.currency,
    status: 'created',
  });

  booking.paymentId = payment._id;
  await booking.save();

  // NEVER send keySecret to client.
  return res.status(200).json({
    data: {
      orderId: order.id,
      keyId: config.razorpay.keyId,
      amountInPaise: order.amount,
      currency: order.currency,
      bookingId: booking._id,
      paymentDocId: payment._id,
    },
  });
};

// ── POST /api/payments/webhook ─────────────────────────────────────────────
// req.body is a raw Buffer — parsed by express.raw(), not express.json().
// Signature verification MUST happen before any payload data is trusted.
export const handleWebhook = async (req, res) => {
  const signature = req.headers['x-razorpay-signature'];
  if (!signature) {
    return res.status(400).json({ message: 'Missing X-Razorpay-Signature header.' });
  }

  const rawBody = req.body; // Buffer
  let isValid = false;
  try {
    isValid = verifyWebhookSignature(rawBody, signature);
  } catch (err) {
    console.error('[webhook] Signature check threw:', err.message);
    return res.status(400).json({ message: 'Signature verification error.' });
  }

  if (!isValid) {
    console.warn('[webhook] Rejected — invalid signature.');
    return res.status(400).json({ message: 'Invalid signature.' });
  }

  // Signature is valid — safe to trust the payload now.
  let payload;
  try {
    payload = JSON.parse(rawBody.toString('utf8'));
  } catch {
    return res.status(400).json({ message: 'Malformed JSON payload.' });
  }

  const event = payload.event;
  const paymentEntity = payload.payload?.payment?.entity;

  console.log(`[webhook] Received event: ${event}`);

  if (!paymentEntity?.order_id) {
    console.warn('[webhook] No payment entity in payload — skipping DB update.');
    return res.status(200).json({ message: 'ok' });
  }

  try {
    const payment = await Payment.findOne({ providerOrderId: paymentEntity.order_id });
    if (!payment) {
      console.warn(`[webhook] No Payment doc for orderId=${paymentEntity.order_id}`);
      return res.status(200).json({ message: 'ok' });
    }

    payment.rawWebhookPayload = payload;
    payment.providerPaymentId = paymentEntity.id || payment.providerPaymentId;

    if (event === 'payment.captured') {
      payment.status = 'captured';
      await payment.save();
      await Booking.findByIdAndUpdate(payment.bookingId, { status: 'confirmed' });
      console.log(`[webhook] ✓ Booking ${payment.bookingId} confirmed.`);
    } else if (event === 'payment.failed') {
      // Never downgrade an already captured or refunded payment on a late failure event.
      if (!['captured', 'refunded'].includes(payment.status)) {
        payment.status = 'failed';
      }
      await payment.save();
      console.error(
        `[webhook] ✗ Payment failed. bookingId=${payment.bookingId} orderId=${paymentEntity.order_id}`
      );
    } else {
      await payment.save();
      console.log(`[webhook] Unhandled event ${event} — raw payload saved.`);
    }

    return res.status(200).json({ message: 'ok' });
  } catch (err) {
    console.error('[webhook] DB update failed:', err);
    return res.status(500).json({ message: 'Webhook processing failed.' });
  }
};

// ── POST /api/bookings/:id/cancel ──────────────────────────────────────────
export const cancelBooking = async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: 'Booking not found.' });
  const booking = await Booking.findById(req.params.id);
  if (!booking) return res.status(404).json({ message: 'Booking not found.' });
  if (booking.userId.toString() !== req.user.sub)
    return res.status(403).json({ message: 'Not authorized.' });
  if (['cancelled', 'refunded'].includes(booking.status))
    return res.status(400).json({ message: `Booking is already ${booking.status}.` });

  // Cancellation policy.
  const days = booking.travelStartDate ? daysFromNow(booking.travelStartDate) : 7;
  let refundPct = 0;
  if (days >= 7) refundPct = 100;
  else if (days >= 3) refundPct = 50;

  const refundAmount = Math.round((booking.amount * refundPct) / 100);

  booking.status = 'cancelled';
  await booking.save();

  let refundInitiated = false;
  let refundError = null;
  const payment = booking.paymentId
    ? await Payment.findById(booking.paymentId)
    : null;

  if (payment && payment.status === 'captured' && refundAmount > 0) {
    try {
      await createRefund(payment.providerPaymentId, refundAmount);
      payment.status = 'refunded';
      payment.refundAmount = refundAmount;
      await payment.save();
      booking.status = 'refunded';
      await booking.save();
      refundInitiated = true;
      console.log(`[cancel] Refund initiated: ₹${refundAmount} for booking ${booking._id}`);
    } catch (err) {
      // Booking is cancelled, but refund call failed — report clearly for follow-up.
      refundError = 'Automatic refund could not be completed. Please contact support.';
      console.error(`[cancel] Razorpay refund API error: ${err.message}`);
    }
  }

  const baseNote =
    refundPct === 0
      ? 'No refund — travel date is within 3 days.'
      : refundPct === 50
      ? '50% refund — travel date is 3–6 days away.'
      : 'Full refund — travel date is 7+ days away.';

  return res.status(200).json({
    data: booking,
    refundPolicy: {
      daysUntilTravel: Math.max(0, days),
      refundPercentage: refundPct,
      refundAmount,
      currency: booking.currency,
      refundInitiated,
      note: refundError ? `${baseNote} ${refundError}` : baseNote,
    },
  });
};

// ── GET /api/bookings/mine ─────────────────────────────────────────────────
export const getMyBookings = async (req, res) => {
  const bookings = await Booking.find({ userId: req.user.sub })
    .populate('packageId', 'title price durationDays images')
    .populate('itineraryId', 'title')
    .populate('destinationId', 'name country images')
    .populate('paymentId', 'status providerOrderId providerPaymentId amount')
    .sort({ createdAt: -1 });
  return res.status(200).json({ data: bookings });
};

// ── GET /api/bookings/:id ──────────────────────────────────────────────────
export const getBookingById = async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: 'Booking not found.' });
  const booking = await Booking.findById(req.params.id)
    .populate('packageId', 'title price durationDays images inclusions')
    .populate('itineraryId', 'title')
    .populate('destinationId', 'name country images')
    .populate('paymentId', 'status providerOrderId providerPaymentId amount refundAmount');

  if (!booking) return res.status(404).json({ message: 'Booking not found.' });
  if (booking.userId.toString() !== req.user.sub)
    return res.status(403).json({ message: 'Not authorized.' });

  return res.status(200).json({ data: booking });
};
