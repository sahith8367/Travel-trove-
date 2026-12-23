import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const chatRoomSchema = new Schema(
  {
    destinationId: { type: Schema.Types.ObjectId, ref: 'Destination' },
    packageId: { type: Schema.Types.ObjectId, ref: 'Package', default: null },
    name: { type: String },
    description: { type: String, default: '' },
    isPrivate: { type: Boolean, default: false },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    invitedUsers: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    pendingInvites: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    members: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    dateRangeStart: { type: Date },
    dateRangeEnd: { type: Date },
  },
  { timestamps: true }
);

chatRoomSchema.index({ destinationId: 1 });

export default model('ChatRoom', chatRoomSchema);
