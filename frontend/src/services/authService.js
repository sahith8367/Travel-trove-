import { api } from './api.js';

export const authService = {
  login: (emailOrPhone, password) =>
    api.post('/auth/login', { emailOrPhone, password }).then((r) => r.data),
  signup: (payload) =>
    api.post('/auth/signup', payload).then((r) => r.data),
  logout: () =>
    api.post('/auth/logout').then((r) => r.data),
  refreshToken: () =>
    api.post('/auth/refresh-token').then((r) => r.data),
  getMe: () =>
    api.get('/auth/me').then((r) => r.data.data),
};
