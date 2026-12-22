import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const favoriteGuideSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    destinationId: { type: Schema.Types.ObjectId, ref: 'Destination', required: true },
  },
  { timestamps: true }
);

favoriteGuideSchema.index({ userId: 1, destinationId: 1 }, { unique: true });

export default model('FavoriteGuide', favoriteGuideSchema);
