import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const reviewSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    targetType: {
      type: String,
      enum: ['destination', 'package', 'itinerary', 'hotel', 'restaurant'],
      required: true,
    },
    targetId: { type: Schema.Types.ObjectId, required: true },
    rating: { type: Number, min: 1, max: 5, required: true },
    text: { type: String },
    location: { type: String },
    activity: { type: String },
    images: [{ type: String }],
    helpfulVotes: { type: Number, default: 0 },
    // Tracks which users have already voted so duplicates are blocked.
    // Limitation: this grows unboundedly on very popular reviews. For scale,
    // replace with a separate HelpfulVote collection. Fine for MVP.
    helpfulVoters: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

reviewSchema.index({ targetType: 1, targetId: 1 });

export default model('Review', reviewSchema);
