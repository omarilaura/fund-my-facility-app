import { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('afyamtaa_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('afyamtaa_access');
    if (token && !user) {
      setLoading(true);
      api
        .get('/auth/me/')
        .then((res) => {
          setUser(res.data);
          localStorage.setItem('afyamtaa_user', JSON.stringify(res.data));
        })
        .catch(() => logout())
        .finally(() => setLoading(false));
    }
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login/', { email, password });
    localStorage.setItem('afyamtaa_access', res.data.access);
    localStorage.setItem('afyamtaa_refresh', res.data.refresh);
    localStorage.setItem('afyamtaa_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    return res.data.user;
  };

  const logout = () => {
    localStorage.removeItem('afyamtaa_access');
    localStorage.removeItem('afyamtaa_refresh');
    localStorage.removeItem('afyamtaa_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);