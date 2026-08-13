import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext.jsx';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

const SocketCtx = createContext(null);
export const useSocket = () => useContext(SocketCtx);

export function SocketProvider({ children }) {
  const { accessToken } = useAuth();
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    if (!accessToken) {
      setSocket((prev) => { prev?.disconnect(); return null; });
      return;
    }

    const s = io(SOCKET_URL, {
      auth: { token: accessToken },
      transports: ['websocket'],
    });

    s.on('connect_error', (err) => {
      console.warn('[socket] connect_error:', err.message);
    });

    setSocket(s);
    return () => {
      s.disconnect();
      setSocket(null);
    };
  }, [accessToken]);

  return <SocketCtx.Provider value={socket}>{children}</SocketCtx.Provider>;
}
