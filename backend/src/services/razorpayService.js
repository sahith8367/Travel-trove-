import Razorpay from 'razorpay';
import crypto from 'crypto';
import config from '../config/index.js';

const razorpay = new Razorpay({
  key_id: config.razorpay.keyId,
  key_secret: config.razorpay.keySecret,
});

/**
 * Create a Razorpay order.
 * @param {number} amount - Amount in INR (rupees, NOT paise).
 * @param {string} currency - ISO 4217 currency code. Defaults to 'INR'.
 * @param {string} receipt  - Unique receipt identifier (max 40 chars).
 */
export const createOrder = (amount, currency = 'INR', receipt) =>
  razorpay.orders.create({
    amount: Math.round(amount * 100), // Razorpay works in paise
    currency,
    receipt: receipt.slice(0, 40),    // API hard limit
  });

/**
 * Verify the HMAC-SHA256 webhook signature.
 * Razorpay signs the raw request body with RAZORPAY_KEY_SECRET.
 *
 * MUST receive the unmodified raw bytes — any JSON parsing beforehand
 * changes whitespace/ordering and breaks the comparison.
 *
 * @param {Buffer} rawBody   - Unmodified request body buffer.
 * @param {string} signature - Value of X-Razorpay-Signature header.
 * @returns {boolean}
 */
export const verifyWebhookSignature = (rawBody, signature) => {
  if (!rawBody || !signature || typeof signature !== 'string') return false;

  const expected = crypto
    .createHmac('sha256', config.razorpay.keySecret)
    .update(rawBody)
    .digest('hex');

  const expectedBuf = Buffer.from(expected);
  const signatureBuf = Buffer.from(signature);

  // Lengths must match before timingSafeEqual or it throws.
  if (expectedBuf.length !== signatureBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, signatureBuf);
};

/**
 * Initiate a refund on a captured payment.
 * @param {string} providerPaymentId - Razorpay payment ID (pay_xxx).
 * @param {number} amountInRupees    - Amount to refund in INR.
 */
export const createRefund = (providerPaymentId, amountInRupees) =>
  razorpay.payments.refund(providerPaymentId, {
    amount: Math.round(amountInRupees * 100),
  });
