import { api } from './api.js';

export const destinationService = {
  list: (params) =>
    api.get('/destinations', { params }).then((r) => r.data),
  getById: (id) =>
    api.get(`/destinations/${id}`).then((r) => r.data.data),
  getFavorites: () =>
    api.get('/destinations/favorites').then((r) => r.data.data ?? []),
  toggleFavorite: (id) =>
    api.post(`/destinations/${id}/favorite`).then((r) => r.data),
  create: (payload) =>
    api.post('/destinations', payload).then((r) => r.data),
  update: (id, payload) =>
    api.put(`/destinations/${id}`, payload).then((r) => r.data),
  remove: (id) =>
    api.delete(`/destinations/${id}`).then((r) => r.data),
  getPlaces: (destinationId, params = {}) =>
    api.get(`/places/destination/${destinationId}`, { params }).then((r) => r.data.data ?? []),
  createPlace: (payload) =>
    api.post('/places', payload).then((r) => r.data),
  updatePlace: (id, payload) =>
    api.put(`/places/${id}`, payload).then((r) => r.data),
  deletePlace: (id) =>
    api.delete(`/places/${id}`).then((r) => r.data),
};
