import { createContext, useContext, useState } from 'react';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('chat_user')) || null);
  const [token, setToken] = useState(() => localStorage.getItem('chat_token') || null);

  const setAuth = (newUser, newToken) => {
    localStorage.setItem('chat_user', JSON.stringify(newUser));
    localStorage.setItem('chat_token', newToken);
    setUser(newUser);
    setToken(newToken);
  };

  const logout = () => {
    localStorage.removeItem('chat_user');
    localStorage.removeItem('chat_token');
    setUser(null);
    setToken(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, setAuth, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
