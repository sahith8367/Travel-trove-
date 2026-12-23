import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const activitySchema = new Schema(
  {
    time: { type: String },
    title: { type: String },
    location: { type: String },
    notes: { type: String },
    cost: { type: Number },
  },
  { _id: false }
);

const daySchema = new Schema(
  {
    dayNumber: { type: Number },
    activities: [activitySchema],
  },
  { _id: false }
);

const itinerarySchema = new Schema(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    destinationId: { type: Schema.Types.ObjectId, ref: 'Destination' },
    title: { type: String, required: true },
    image: { type: String, default: '' },
    startDate: { type: Date },
    endDate: { type: Date },
    preferences: [{ type: String }],
    isTemplate: { type: Boolean, default: false },
    clonedFrom: { type: Schema.Types.ObjectId, ref: 'Itinerary', default: null },
    days: [daySchema],
    favoritesCount: { type: Number, default: 0 },
    followers: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

itinerarySchema.index({ destinationId: 1 });
itinerarySchema.index({ destinationId: 1, followers: 1 });

export default model('Itinerary', itinerarySchema);
