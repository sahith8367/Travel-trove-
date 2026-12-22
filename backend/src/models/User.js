import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const userSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, unique: true, sparse: true },
    phone: { type: String, unique: true, sparse: true },
    passwordHash: { type: String },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    avatarUrl: { type: String },
    preferences: {
      budget: { type: String },
      tripType: { type: String },
      interests: [{ type: String }],
    },
    socialOptIn: { type: Boolean, default: true },
    savedItineraries: [{ type: Schema.Types.ObjectId, ref: 'Itinerary' }],
  },
  { timestamps: true }
);

// At least one of email or phone must be present.
userSchema.pre('validate', async function () {
  if (!this.email && !this.phone) {
    this.invalidate('email', 'At least one of email or phone is required.');
  }
});

export default model('User', userSchema);
