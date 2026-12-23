import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import config from './index.js';
import ChatRoom from '../models/ChatRoom.js';
import Message from '../models/Message.js';
import { isValidId } from '../utils/helpers.js';

let io;

// ── Socket.io auth middleware ──────────────────────────────────────────────
// Reads JWT from socket.handshake.auth.token and attaches decoded payload
// to socket.user. Rejects the connection if the token is missing or invalid.
const jwtMiddleware = (socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) return next(new Error('Authentication required.'));
  try {
    socket.user = jwt.verify(token, config.jwtSecret);
    next();
  } catch {
    next(new Error('Invalid or expired token.'));
  }
};

// ── Helpers ────────────────────────────────────────────────────────────────
const isMemberOf = (room, userId) =>
  room.members.some((m) => m.toString() === userId.toString());

// ── Event handlers ─────────────────────────────────────────────────────────
const registerHandlers = (socket) => {
  const userId = socket.user.sub;
  console.log(`[socket] connected  id=${socket.id}  user=${userId}`);

  // join_room ───────────────────────────────────────────────────────────────
  // Client must call this before sending messages.
  // Verifies DB membership so a raw socket.join cannot bypass the guard.
  socket.on('join_room', async (roomId, callback) => {
    try {
      if (!isValidId(roomId)) return callback?.({ error: 'Room not found.' });
      const room = await ChatRoom.findById(roomId);
      if (!room) return callback?.({ error: 'Room not found.' });
      if (!isMemberOf(room, userId)) return callback?.({ error: 'Not a member of this room.' });

      socket.join(roomId);
      console.log(`[socket] user=${userId} joined room=${roomId}`);
      callback?.({ success: true });
    } catch (err) {
      callback?.({ error: err.message });
    }
  });

  // send_message ─────────────────────────────────────────────────────────────
  // Re-checks DB membership on every send so revoking membership mid-session works.
  socket.on('send_message', async ({ roomId, text, imageUrl } = {}, callback) => {
    try {
      if (!isValidId(roomId)) return callback?.({ error: 'Room not found.' });
      const room = await ChatRoom.findById(roomId);
      if (!room) return callback?.({ error: 'Room not found.' });
      if (!isMemberOf(room, userId)) return callback?.({ error: 'Not a member of this room.' });
      if (!text && !imageUrl) return callback?.({ error: 'Message must have text or an image.' });

      const message = await Message.create({ roomId, senderId: userId, text, imageUrl });
      const populated = await message.populate('senderId', 'name avatarUrl');

      // Broadcast to EVERYONE in the room (including the sender).
      io.to(roomId).emit('new_message', populated);
      callback?.({ success: true, messageId: message._id });
    } catch (err) {
      callback?.({ error: err.message });
    }
  });

  // typing ───────────────────────────────────────────────────────────────────
  // Lightweight indicator — only broadcast if this socket already joined the room.
  socket.on('typing', ({ roomId, isTyping } = {}) => {
    if (!roomId || !socket.rooms.has(roomId)) return;
    socket.to(roomId).emit('typing', { userId, isTyping });
  });

  socket.on('disconnect', () => {
    console.log(`[socket] disconnected id=${socket.id}  user=${userId}`);
  });
};

// ── Public API ─────────────────────────────────────────────────────────────
export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: { origin: config.frontendUrl || 'http://localhost:5173', credentials: true },
  });

  io.use(jwtMiddleware);
  io.on('connection', registerHandlers);

  console.log('[socket] Socket.io initialized');
  return io;
};

export const getIO = () => {
  if (!io) throw new Error('Socket.io not initialized — call initSocket(server) first.');
  return io;
};