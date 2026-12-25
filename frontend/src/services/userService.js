import { api } from './api.js';

export const userService = {
  search: (query) =>
    api.get('/users/search', { params: { query } }).then((r) => r.data.data ?? []),
  updateProfile: (payload) =>
    api.put('/users/me', payload).then((r) => r.data),
};
