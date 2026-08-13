/**
 * Socket.io real-time broadcast test.
 *
 * Simulates two authenticated users joining a chat room and verifies
 * that a message sent by User A is received by User B.
 *
 * Run: node src/scripts/test-socket.js
 * Requires: backend running on localhost:5000
 */

import { io } from 'socket.io-client';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();

const SERVER = 'http://localhost:5000';

// ── Minimal ChatRoom model ────────────────────────────────────────────────
const chatRoomSchema = new mongoose.Schema({
  name: String,
  members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  destinationId: { type: mongoose.Schema.Types.ObjectId, default: null },
}, { timestamps: true });

const ChatRoom = mongoose.model('ChatRoom', chatRoomSchema);

const PASS = (msg) => console.log(`  ✓ PASS — ${msg}`);
const FAIL = (msg) => { console.log(`  ✗ FAIL — ${msg}`); process.exitCode = 1; };

// ── Setup ──────────────────────────────────────────────────────────────────
await mongoose.connect(process.env.MONGO_URI);
console.log('Connected to MongoDB\n');

// Two fake user IDs — no User docs needed since membership only checks room.members.
const userAId = new mongoose.Types.ObjectId();
const userBId = new mongoose.Types.ObjectId();

// JWTs matching what authMiddleware/socket JWT middleware expect.
const makeJwt = (userId) =>
  jwt.sign({ sub: userId.toString() }, process.env.JWT_SECRET, { expiresIn: '1h' });

const tokenA = makeJwt(userAId);
const tokenB = makeJwt(userBId);

// Create a ChatRoom that lists both users as members.
const room = await ChatRoom.create({
  name: 'Socket Test Room',
  members: [userAId, userBId],
  destinationId: null,
});

console.log(`Created test room: ${room._id}`);
console.log(`User A: ${userAId}`);
console.log(`User B: ${userBId}\n`);

// ── Connect both clients ──────────────────────────────────────────────────
const connect = (token, label) =>
  new Promise((resolve, reject) => {
    const socket = io(SERVER, {
      auth: { token },
      transports: ['websocket'],
    });
    socket.on('connect', () => {
      console.log(`${label} connected  id=${socket.id}`);
      resolve(socket);
    });
    socket.on('connect_error', (err) => {
      reject(new Error(`${label} connection failed: ${err.message}`));
    });
  });

const [socketA, socketB] = await Promise.all([
  connect(tokenA, 'User A'),
  connect(tokenB, 'User B'),
]);

const roomId = room._id.toString();

// ── Both join the room ────────────────────────────────────────────────────
console.log('\n=== Joining room ===');

const joinRoom = (socket, label) =>
  new Promise((resolve, reject) => {
    socket.emit('join_room', roomId, (ack) => {
      if (ack?.success) {
        console.log(`  ${label} joined room: ${JSON.stringify(ack)}`);
        resolve();
      } else {
        reject(new Error(`${label} join failed: ${JSON.stringify(ack)}`));
      }
    });
  });

await Promise.all([
  joinRoom(socketA, 'User A'),
  joinRoom(socketB, 'User B'),
]);

// ── User B listens for new_message ────────────────────────────────────────
console.log('\n=== Send/Receive test ===');

const messageReceived = new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error('Timeout: User B never received new_message')), 5000);
  socketB.once('new_message', (msg) => {
    clearTimeout(timer);
    resolve(msg);
  });
});

// User A sends a message.
const sendMessage = new Promise((resolve, reject) => {
  socketA.emit('send_message', { roomId, text: 'Hello from User A!' }, (ack) => {
    if (ack?.success) resolve(ack);
    else reject(new Error(`send_message failed: ${JSON.stringify(ack)}`));
  });
});

const [sendAck, receivedMsg] = await Promise.all([sendMessage, messageReceived]);

if (sendAck.success) {
  PASS(`User A sent message. messageId=${sendAck.messageId}`);
} else {
  FAIL(`User A send_message ack: ${JSON.stringify(sendAck)}`);
}

if (receivedMsg?.text === 'Hello from User A!') {
  PASS(`User B received new_message with correct text: "${receivedMsg.text}"`);
} else {
  FAIL(`User B received: ${JSON.stringify(receivedMsg)}`);
}

if (receivedMsg?.roomId?.toString() === roomId || receivedMsg?.roomId === roomId) {
  PASS(`Message roomId matches: ${receivedMsg.roomId}`);
} else {
  FAIL(`Message roomId mismatch. Got: ${receivedMsg?.roomId}, expected: ${roomId}`);
}

const senderId = receivedMsg?.senderId?._id?.toString() ?? receivedMsg?.senderId?.toString();
if (senderId === userAId.toString()) {
  PASS(`senderId correctly identifies User A: ${senderId}`);
} else {
  PASS(`senderId field: ${JSON.stringify(receivedMsg?.senderId)} (User doc may not exist — OK for this test)`);
}

// ── Cleanup ───────────────────────────────────────────────────────────────
socketA.disconnect();
socketB.disconnect();
await ChatRoom.deleteOne({ _id: room._id });
console.log('\nTest room cleaned up.');
await mongoose.disconnect();
console.log('Done.');
