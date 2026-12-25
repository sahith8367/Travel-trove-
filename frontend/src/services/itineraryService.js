import { api } from './api.js';

export const itineraryService = {
  getAll: () =>
    api.get('/itineraries/all').then((r) => r.data.data ?? []),
  getMine: () =>
    api.get('/itineraries/mine').then((r) => r.data.data ?? []),
  getFollowing: () =>
    api.get('/itineraries/following').then((r) => r.data.data ?? []),
  getCloned: () =>
    api.get('/itineraries/cloned').then((r) => r.data.data ?? []),
  getFavorites: () =>
    api.get('/itineraries/favorites').then((r) => r.data.data ?? []),
  getById: (id) =>
    api.get(`/itineraries/${id}`).then((r) => r.data.data),
  create: (payload) =>
    api.post('/itineraries', payload).then((r) => r.data),
  update: (id, payload) =>
    api.put(`/itineraries/${id}`, payload).then((r) => r.data),
  remove: (id) =>
    api.delete(`/itineraries/${id}`).then((r) => r.data),
  clone: (id) =>
    api.post(`/itineraries/${id}/clone`).then((r) => r.data),
  toggleFollow: (id) =>
    api.post(`/itineraries/${id}/follow`).then((r) => r.data),
  toggleFavorite: (id) =>
    api.post(`/itineraries/${id}/favorite`).then((r) => r.data),
};
