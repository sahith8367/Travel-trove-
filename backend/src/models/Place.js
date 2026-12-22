import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const placeSchema = new Schema(
  {
    destinationId: { type: Schema.Types.ObjectId, ref: 'Destination', required: true },
    name: { type: String, required: true },
    type: { type: String, enum: ['hotel', 'restaurant', 'activity'] },
    description: { type: String },
    priceRange: { type: String },
    rating: { type: Number },
    location: {
      lat: { type: Number },
      lng: { type: Number },
    },
    images: [{ type: String }],
    sourceApiId: { type: String },
  },
  { timestamps: true }
);

export default model('Place', placeSchema);
