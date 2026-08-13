import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { api, setAccessToken } from '../api/axiosInstance.js';

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [user, setUser]         = useState(null);
  const [accessToken, setToken] = useState(null);
  const [loading, setLoading]   = useState(true);

  const applyAuth = useCallback((token, userData) => {
    setAccessToken(token);   // module-level — interceptor reads this
    setToken(token);
    setUser(userData);
  }, []);

  // On mount: try to restore session using the httpOnly refresh cookie.
  useEffect(() => {
    (async () => {
      try {
        const { data: rData } = await api.post('/auth/refresh-token');
        setAccessToken(rData.accessToken);           // set before /auth/me
        const { data: meData } = await api.get('/auth/me');
        applyAuth(rData.accessToken, meData.data);
      } catch {
        /* no active session — stay logged out */
      } finally {
        setLoading(false);
      }
    })();

    const onForcedLogout = () => applyAuth(null, null);
    window.addEventListener('auth:logout', onForcedLogout);
    return () => window.removeEventListener('auth:logout', onForcedLogout);
  }, [applyAuth]);

  const login = async (emailOrPhone, password) => {
    const { data } = await api.post('/auth/login', { emailOrPhone, password });
    applyAuth(data.accessToken, data.user);
    return data.user;
  };

  const signup = async (payload) => {
    const { data } = await api.post('/auth/signup', payload);
    applyAuth(data.accessToken, data.user);
    return data.user;
  };

  const logout = async () => {
    try { await api.post('/auth/logout'); } catch { /* ignore */ }
    applyAuth(null, null);
  };

  const updateUser = (patch) => setUser((u) => ({ ...u, ...patch }));

  return (
    <AuthCtx.Provider value={{ user, accessToken, login, signup, logout, updateUser, loading }}>
      {children}
    </AuthCtx.Provider>
  );
}
