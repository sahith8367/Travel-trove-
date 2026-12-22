import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const destinationSchema = new Schema(
  {
    name: { type: String, required: true },
    country: { type: String },
    description: { type: String },
    history: { type: String },
    culture: { type: String },
    attractions: [{ type: String }],
    activities: [{ type: String }],
    images: [{ type: String }],
    tags: [{ type: String }],
    bestSeasons: [{ type: String }],
    avgBudgetPerDay: { type: Number },
    location: {
      lat: { type: Number },
      lng: { type: Number },
    },
  },
  { timestamps: true }
);

// Full-text search on name, country, description, and tags.
destinationSchema.index({ name: 'text', country: 'text', description: 'text', tags: 'text' });

export default model('Destination', destinationSchema);
