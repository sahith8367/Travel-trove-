import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const packageSchema = new Schema(
  {
    destinationId: { type: Schema.Types.ObjectId, ref: 'Destination', required: true },
    title: { type: String, required: true },
    description: { type: String },
    price: { type: Number, required: true },
    durationDays: { type: Number },
    inclusions: [{ type: String }],
    images: [{ type: String }],
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export default model('Package', packageSchema);
