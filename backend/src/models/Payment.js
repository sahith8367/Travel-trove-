import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const paymentSchema = new Schema(
  {
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    provider: { type: String, enum: ['razorpay', 'stripe'] },
    providerPaymentId: { type: String },
    providerOrderId: { type: String },
    amount: { type: Number },
    currency: { type: String },
    status: {
      type: String,
      enum: ['created', 'authorized', 'captured', 'failed', 'refunded'],
      default: 'created',
    },
    refundAmount: { type: Number, default: 0 },
    rawWebhookPayload: { type: Object },
  },
  { timestamps: true }
);

export default model('Payment', paymentSchema);
