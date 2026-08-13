import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const bookingSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    packageId: { type: Schema.Types.ObjectId, ref: 'Package' },
    itineraryId: { type: Schema.Types.ObjectId, ref: 'Itinerary', default: null },
    destinationId: { type: Schema.Types.ObjectId, ref: 'Destination' },
    travelStartDate: { type: Date },
    travelEndDate: { type: Date },
    numTravelers: { type: Number },
    amount: { type: Number },
    currency: { type: String, default: 'INR' },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'completed', 'cancelled', 'refunded'],
      default: 'pending',
    },
    paymentId: { type: Schema.Types.ObjectId, ref: 'Payment', default: null },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

// Alias so frontend can use either booking.amount or booking.totalAmount
bookingSchema.virtual('totalAmount').get(function () {
  return this.amount;
});

export default model('Booking', bookingSchema);
