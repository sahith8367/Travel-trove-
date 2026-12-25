import { api } from './api.js';

export const chatService = {
  getPublicRooms: () =>
    api.get('/chatrooms/public').then((r) => r.data.data ?? []),
  getMyRooms: () =>
    api.get('/chatrooms/mine').then((r) => r.data.data ?? []),
  getMyInvitations: () =>
    api.get('/chatrooms/invitations').then((r) => r.data.data ?? []),
  getRoomById: (roomId) =>
    api.get(`/chatrooms/${roomId}`).then((r) => r.data.data),
  getMessages: (roomId) =>
    api.get(`/chatrooms/${roomId}/messages`).then((r) => r.data),
  sendMessage: (roomId, text) =>
    api.post(`/chatrooms/${roomId}/messages`, { text }).then((r) => r.data),
  createRoom: (payload) =>
    api.post('/chatrooms', payload).then((r) => r.data),
  joinRoom: (roomId) =>
    api.post(`/chatrooms/${roomId}/join`).then((r) => r.data),
  inviteUser: (roomId, userId) =>
    api.post(`/chatrooms/${roomId}/invite`, { userId }).then((r) => r.data),
  acceptInvite: (roomId) =>
    api.post(`/chatrooms/${roomId}/accept-invite`).then((r) => r.data),
  declineInvite: (roomId) =>
    api.post(`/chatrooms/${roomId}/decline-invite`).then((r) => r.data),
  removeMember: (roomId, memberId) =>
    api.delete(`/chatrooms/${roomId}/members/${memberId}`).then((r) => r.data),
  leaveRoom: (roomId) =>
    api.post(`/chatrooms/${roomId}/leave`).then((r) => r.data),
  deleteRoom: (roomId) =>
    api.delete(`/chatrooms/${roomId}`).then((r) => r.data),
  shareItinerary: (roomId, itineraryId) =>
    api.post(`/chatrooms/${roomId}/share-itinerary`, { itineraryId }).then((r) => r.data),
};
