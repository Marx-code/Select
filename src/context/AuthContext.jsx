import { createContext, useContext, useState, useEffect } from 'react';
import { getSession, setSession, clearSession, getUsers } from '../utils/storage';
import { isAdminRole } from '../utils/helpers';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const session = getSession();
    if (session) {
      // Verify user still exists and is active
      const users = getUsers();
      const currentUser = users.find((u) => u.id === session.id);
      if (currentUser && (isAdminRole(currentUser.role) || currentUser.status === 'active')) {
        setUser(currentUser);
      } else {
        clearSession();
      }
    }
    setLoading(false);
  }, []);

  const login = (username, password) => {
    const users = getUsers();
    const found = users.find((u) => u.username === username && u.password === password);

    if (!found) {
      return { success: false, message: 'Usuário ou senha incorretos.' };
    }

    if (!isAdminRole(found.role) && found.status === 'inactive') {
      return { success: false, message: 'Usuário inativo. Contate o administrador.' };
    }

    setUser(found);
    setSession(found);
    return { success: true, user: found };
  };

  const logout = () => {
    setUser(null);
    clearSession();
  };

  const refreshUser = () => {
    if (user) {
      const users = getUsers();
      const updated = users.find((u) => u.id === user.id);
      if (updated) {
        setUser(updated);
        setSession(updated);
      }
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
