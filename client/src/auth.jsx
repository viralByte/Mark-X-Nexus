import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, token } from './api.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);
const tz = () => -new Date().getTimezoneOffset();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!token.get());

  const refresh = useCallback(async () => {
    try { setUser((await api.get('/auth/me')).user); } catch { setUser(null); } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    if (token.get()) refresh();
    const out = () => setUser(null);
    window.addEventListener('nexus-logout', out);
    return () => window.removeEventListener('nexus-logout', out);
  }, [refresh]);

  const enter = (d) => { token.set(d.token); setUser(d.user); };
  const value = {
    user, loading, refresh, setUser,
    login: async (email, password) => enter(await api.post('/auth/login', { email, password, tzOffset: tz() })),
    register: async (name, email, password) => enter(await api.post('/auth/register', { name, email, password, tzOffset: tz() })),
    logout: () => { token.clear(); setUser(null); },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}