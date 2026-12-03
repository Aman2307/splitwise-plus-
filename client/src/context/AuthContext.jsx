import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from '../api';
const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!(localStorage.getItem('token') || localStorage.getItem('refreshToken')));

  useEffect(() => {
    if (!localStorage.getItem('token') && !localStorage.getItem('refreshToken')) return;
    api('/auth/me').then(d => setUser(d.user)).catch(error => {
      if (error.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
      }
    }).finally(() => setLoading(false));
  }, []);

  const authenticate = useCallback(async (mode, body) => {
    const d = await api(`/auth/${mode}`, { method: 'POST', body });
    localStorage.setItem('token', d.token);
    localStorage.setItem('refreshToken', d.refreshToken);
    setUser(d.user);
  }, []);
  const logout = useCallback(() => {
    const refreshToken = localStorage.getItem('refreshToken');
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    setUser(null);
    if (refreshToken) {
      api('/auth/logout', { method: 'POST', body: { refreshToken } })
        .catch(error => console.error('Could not revoke refresh token:', error));
    }
  }, []);

  return <Ctx.Provider value={{ user, loading, authenticate, logout }}>{children}</Ctx.Provider>;
}
