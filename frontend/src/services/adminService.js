import { api } from './api.js';

export const adminService = {
  getStats: () =>
    api.get('/admin/stats').then((r) => r.data.data),

  // Users
  listUsers: (search = '') =>
    api.get('/admin/users', { params: search ? { search } : {} }).then((r) => r.data.data ?? []),
  createUser: (payload) =>
    api.post('/admin/users', payload).then((r) => r.data),
  updateUser: (id, payload) =>
    api.put(`/admin/users/${id}`, payload).then((r) => r.data),
  deleteUser: (id) =>
    api.delete(`/admin/users/${id}`).then((r) => r.data),

  // Groups & Messages
  listGroups: () =>
    api.get('/admin/groups').then((r) => r.data.data ?? []),
  updateGroup: (id, payload) =>
    api.put(`/admin/groups/${id}`, payload).then((r) => r.data),
  deleteGroup: (id) =>
    api.delete(`/admin/groups/${id}`).then((r) => r.data),
  removeGroupMember: (groupId, userId) =>
    api.delete(`/admin/groups/${groupId}/members/${userId}`).then((r) => r.data),
  listGroupMessages: (groupId) =>
    api.get(`/admin/groups/${groupId}/messages`).then((r) => r.data.data ?? []),
  deleteMessage: (messageId) =>
    api.delete(`/admin/messages/${messageId}`).then((r) => r.data),

  // Reviews
  updateReview: (id, payload) =>
    api.put(`/admin/reviews/${id}`, payload).then((r) => r.data),

  // Guide cover image upload
  uploadImage: (file) => {
    const formData = new FormData();
    formData.append('image', file);
    return api.post('/admin/uploads', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data);
  },
};
