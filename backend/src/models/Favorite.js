import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const favoriteSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    itineraryId: { type: Schema.Types.ObjectId, ref: 'Itinerary', required: true },
  },
  { timestamps: true }
);

// One favorite per (user, itinerary) pair.
favoriteSchema.index({ userId: 1, itineraryId: 1 }, { unique: true });

export default model('Favorite', favoriteSchema);
