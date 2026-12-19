import { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('fundmyfacility_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('fundmyfacility_access');
    if (token && !user) {
      setLoading(true);
      api
        .get('/auth/me/')
        .then((res) => {
          setUser(res.data);
          localStorage.setItem('fundmyfacility_user', JSON.stringify(res.data));
        })
        .catch(() => logout())
        .finally(() => setLoading(false));
    }
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login/', { email, password });
    localStorage.setItem('fundmyfacility_access', res.data.access);
    localStorage.setItem('fundmyfacility_refresh', res.data.refresh);
    localStorage.setItem('fundmyfacility_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    return res.data.user;
  };

  const logout = () => {
    localStorage.removeItem('fundmyfacility_access');
    localStorage.removeItem('fundmyfacility_refresh');
    localStorage.removeItem('fundmyfacility_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);