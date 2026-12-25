import { api } from './api.js';

export const reviewService = {
  listByTarget: (params) =>
    api.get('/reviews', { params }).then((r) => r.data),
  listAll: (params) =>
    api.get('/reviews/all', { params }).then((r) => r.data),
  canReview: (targetType, targetId) =>
    api.get('/reviews/can-review', { params: { targetType, targetId } }).then((r) => r.data),
  submit: (payload) =>
    api.post('/reviews', payload).then((r) => r.data),
  remove: (id) =>
    api.delete(`/reviews/${id}`).then((r) => r.data),
};
