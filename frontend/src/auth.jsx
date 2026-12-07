import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, setOnUnauthorized, tokenStore } from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  const muatProfil = useCallback(async () => {
    if (!tokenStore.get()) {
      setUser(null);
      return;
    }
    try {
      setUser(await api('/auth/me'));
    } catch {
      logout();
    }
  }, [logout]);

  useEffect(() => {
    setOnUnauthorized(logout);
    muatProfil().finally(() => setLoading(false));
  }, [logout, muatProfil]);

  const login = async (username, password) => {
    const { token } = await api('/auth/login', { method: 'POST', body: { username, password } });
    tokenStore.set(token);
    await muatProfil();
  };

  const register = async (username, password) => {
    await api('/auth/register', { method: 'POST', body: { username, password } });
    await login(username, password);
  };

  // Apakah pengguna saat ini memiliki salah satu peran yang diminta
  const punyaRole = (...roles) => !!user && roles.includes(user.role);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, punyaRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
