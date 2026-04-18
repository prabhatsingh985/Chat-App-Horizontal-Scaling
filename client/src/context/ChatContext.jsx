import { createContext, useContext, useState, useCallback } from 'react';
import axios from 'axios';
import { useAuth } from './AuthContext';

const ChatContext = createContext();

export const ChatProvider = ({ children }) => {
  const [messages, setMessages] = useState([]);
  const [onlineUsers, setOnlineUsersState] = useState(new Set());
  const [activeRoom, setActiveRoom] = useState('global');
  const [activeUser, setActiveUser] = useState(null);
  const [socket, setSocket] = useState(null);
  const [users, setUsersState] = useState([]);
  const [isUsersLoading, setIsUsersLoading] = useState(false);
  const [isMessagesLoading, setIsMessagesLoading] = useState(false);

  const { token } = useAuth(); // Depend on auth for dynamic fetches

  const setOnlineUsers = useCallback((usersParams) => setOnlineUsersState(new Set(usersParams)), []);
  const setUsers = useCallback((usersList) => {
    setUsersState(usersList);
    setIsUsersLoading(false);
  }, []);

  const addMessage = useCallback((message) => {
    setMessages((prev) => [...prev, message]);
  }, []);

  const setOnlineStatus = useCallback((userId, isOnline) => {
    setOnlineUsersState((prev) => {
      const newOnline = new Set(prev);
      if (isOnline) newOnline.add(userId);
      else newOnline.delete(userId);
      return newOnline;
    });
  }, []);

  const fetchUsers = useCallback(async () => {
    if (!token) return;
    setIsUsersLoading(true);
    try {
      const res = await axios.get(`http://localhost:8080/api/chat/users`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUsersState(res.data);
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setIsUsersLoading(false);
    }
  }, [token]);

  const fetchMessages = useCallback(async (roomId) => {
    if (!token) return;
    setIsMessagesLoading(true);
    try {
      const res = await axios.get(`http://localhost:8080/api/chat/history/${roomId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessages(res.data);
    } catch (error) {
      console.error('Error fetching messages:', error);
    } finally {
      setIsMessagesLoading(false);
    }
  }, [token]);

  return (
    <ChatContext.Provider value={{
      messages, setMessages, addMessage,
      onlineUsers, setOnlineUsers, setOnlineStatus,
      activeRoom, setActiveRoom,
      activeUser, setActiveUser,
      socket, setSocket,
      users, setUsers, fetchUsers, isUsersLoading,
      fetchMessages, isMessagesLoading
    }}>
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};
