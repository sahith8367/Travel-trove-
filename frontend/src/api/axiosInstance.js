import axios from 'axios';

// Use relative /api so Vite's dev-proxy handles it (same-origin = cookies work).
// Override with VITE_API_BASE_URL in production.
const BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

// Token lives in memory — never persisted to localStorage for security.
// AuthContext calls setAccessToken whenever the token changes.
let _token = null;
export const setAccessToken = (t) => { _token = t; };
export const getAccessToken  = () => _token;

export const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: true, // send/receive the httpOnly refresh-token cookie
});

// Attach access token to every request.
api.interceptors.request.use((config) => {
  if (_token) config.headers.Authorization = `Bearer ${_token}`;
  return config;
});

// On 401: try one token refresh, retry original request, else dispatch logout.
let _refreshing = false;
let _waiters    = []; // { resolve, reject }[]

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const orig   = err.config;
    const status = err.response?.status;

    // Never retry the refresh call itself, and only retry once per request.
    if (
      status !== 401 ||
      orig._retry ||
      orig.url?.includes('/auth/refresh-token') ||
      orig.url?.includes('/auth/login') ||
      orig.url?.includes('/auth/signup')
    ) {
      return Promise.reject(err);
    }

    orig._retry = true;

    if (_refreshing) {
      return new Promise((resolve, reject) => _waiters.push({ resolve, reject })).then(
        (token) => { orig.headers.Authorization = `Bearer ${token}`; return api(orig); }
      );
    }

    _refreshing = true;
    try {
      const { data } = await api.post('/auth/refresh-token');
      _token = data.accessToken;
      _waiters.forEach(({ resolve }) => resolve(_token));
      orig.headers.Authorization = `Bearer ${_token}`;
      return api(orig);
    } catch (refreshErr) {
      _token = null;
      _waiters.forEach(({ reject }) => reject(refreshErr));
      window.dispatchEvent(new Event('auth:logout'));
      return Promise.reject(refreshErr);
    } finally {
      _refreshing = false;
      _waiters    = [];
    }
  }
);
