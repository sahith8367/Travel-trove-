import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { setAccessToken } from '../services/api.js';
import { authService } from '../services/authService.js';

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [accessToken, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  const applyAuth = useCallback((token, userData) => {
    setAccessToken(token);
    setToken(token);
    setUser(userData);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const rData = await authService.refreshToken();
        setAccessToken(rData.accessToken);
        const me = await authService.getMe();
        applyAuth(rData.accessToken, me);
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
    const data = await authService.login(emailOrPhone, password);
    applyAuth(data.accessToken, data.user);
    return data.user;
  };

  const signup = async (payload) => {
    const data = await authService.signup(payload);
    applyAuth(data.accessToken, data.user);
    return data.user;
  };

  const logout = async () => {
    try { await authService.logout(); } catch { /* ignore */ }
    applyAuth(null, null);
  };

  const updateUser = useCallback((patch) => setUser((u) => ({ ...u, ...patch })), []);

  return (
    <AuthCtx.Provider value={{ user, accessToken, login, signup, logout, updateUser, loading }}>
      {children}
    </AuthCtx.Provider>
  );
}
