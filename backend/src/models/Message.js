import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const messageSchema = new Schema(
  {
    roomId: { type: Schema.Types.ObjectId, ref: 'ChatRoom', required: true },
    senderId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String },
    imageUrl: { type: String },
    sharedItinerary: {
      itineraryId: { type: Schema.Types.ObjectId, ref: 'Itinerary' },
      title: { type: String },
    },
  },
  { timestamps: true }
);

export default model('Message', messageSchema);
