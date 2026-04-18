import { useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';
import { useChat } from '../context/ChatContext';
import { LogOut, Send, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { format } from 'date-fns';

const ChatLayout = () => {
  const { user, token, logout } = useAuth();
  const { 
    socket, setSocket, messages, addMessage, onlineUsers, setOnlineStatus, 
    activeRoom, setActiveRoom, users, fetchUsers, fetchMessages, 
    activeUser, setActiveUser 
  } = useChat();
  
  const [messageText, setMessageText] = useState('');
  const messagesEndRef = useRef(null);
  const navigate = useNavigate();

  // Scroll to bottom when messages update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Keep a ref of active room for the socket callback closure
  const activeRoomRef = useRef(activeRoom);
  useEffect(() => {
    activeRoomRef.current = activeRoom;
  }, [activeRoom]);

  // Handle Socket Connection and Data Fetching
  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }

    // Connect to websocket with auth token and force true WebSockets
    const newSocket = io('http://localhost:8080', {
      auth: { token },
      transports: ['websocket'], // HLD: Fixes Load Balancer Sticky Session issues
    });

    setSocket(newSocket);

    // Initial Fetch
    fetchUsers();

    // Socket Event Listeners
    newSocket.on('connect', () => {
      console.log('Connected to socket server');
      // Set ourselves as online immediately
      setOnlineStatus(user._id, true);
      // Join global by default on boot
      handleJoinRoom('global', null);
    });

    newSocket.on('user-status', ({ userId, isOnline }) => {
      setOnlineStatus(userId, isOnline);
    });

    newSocket.on('receive-message', (message) => {
      // Basic check: only add if we are currently viewing the room it was sent to
      const currentRoom = activeRoomRef.current;
      if (message.room === currentRoom) {
        addMessage(message);
      }
    });

    return () => {
      newSocket.disconnect();
    };
  }, [token, navigate, setSocket, setOnlineStatus, user._id]);

  const handleLogout = () => {
    if (socket) socket.disconnect();
    logout();
    navigate('/login');
  };

  const handleJoinRoom = (roomId, targetUser) => {
    if (socket && activeRoom !== roomId) {
      socket.emit('join-room', roomId);
      setActiveRoom(roomId);
      setActiveUser(targetUser);
      // HLD: Fetch old messages when opening the room
      fetchMessages(roomId);
    }
  };

  const handleSelectUser = (targetUser) => {
    // Determine a unique, deterministic room ID for 1:1 chat
    const ids = [user._id, targetUser._id].sort();
    const roomId = `${ids[0]}_${ids[1]}`;
    handleJoinRoom(roomId, targetUser);
  };

  const currentOnlineKeys = Array.from(onlineUsers);

  const sendMessage = (e) => {
    e.preventDefault();
    if (messageText.trim() && socket) {
      const msgObj = {
        content: messageText,
        room: activeRoom,
        senderId: user._id, 
        senderName: user.username // Fallback if needed, though db will populate usually
      };
      
      socket.emit('send-message', msgObj);
      setMessageText('');
    }
  };

  return (
    <div className="flex h-screen bg-gray-900 text-gray-100 overflow-hidden">
      
      {/* Sidebar - Channels & Users */}
      <div className="w-72 bg-gray-800 border-r border-gray-700 flex flex-col">
        <div className="p-4 border-b border-gray-700 flex justify-between items-center">
          <h1 className="text-xl font-bold text-blue-400">HLD Chat</h1>
          <button onClick={handleLogout} className="text-gray-400 hover:text-white transition-colors">
            <LogOut size={20} />
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          
          <div>
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Channels</h2>
            <button 
              onClick={() => handleJoinRoom('global', null)}
              className={clsx(
                "w-full text-left px-3 py-2 rounded-md transition-colors font-medium",
                activeRoom === 'global' ? "bg-blue-600 text-white" : "text-gray-300 hover:bg-gray-700"
              )}
            >
              # Global Room
            </button>
          </div>

          <div>
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Users</h2>
            <div className="space-y-1">
              {users.map((u) => {
                const isOnline = currentOnlineKeys.includes(u._id) || u.status === 'online';
                // Deterministic room check to style active state
                const expectedRoomId = [user._id, u._id].sort().join('_');
                const isActive = activeRoom === expectedRoomId;

                return (
                  <button
                    key={u._id}
                    onClick={() => handleSelectUser(u)}
                    className={clsx(
                      "w-full flex items-center gap-3 px-3 py-2 rounded-md transition-colors",
                      isActive ? "bg-gray-700 text-white" : "text-gray-300 hover:bg-gray-750"
                    )}
                  >
                    <div className="relative">
                      <div className="w-8 h-8 rounded-full bg-blue-900/50 flex items-center justify-center text-blue-400 font-medium">
                        {u.username.charAt(0).toUpperCase()}
                      </div>
                      <span className={clsx(
                        "absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-gray-800",
                        isOnline ? "bg-emerald-500" : "bg-gray-500"
                      )}></span>
                    </div>
                    <span className="truncate">{u.username}</span>
                  </button>
                );
              })}
            </div>
          </div>

        </div>
        
        {/* Current User Profile Footer */}
        <div className="p-4 bg-gray-800 border-t border-gray-700 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-indigo-600 flex items-center justify-center text-white font-bold text-lg shadow-inner">
            {user?.username?.charAt(0).toUpperCase() || <User size={20} />}
          </div>
          <div>
            <div className="font-semibold text-sm">{user?.username}</div>
            <div className="text-xs text-emerald-400 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 block"></span>
              Online
            </div>
          </div>
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col bg-gray-900 relative">
        
        {/* Chat Header */}
        <div className="h-16 border-b border-gray-800 flex items-center px-6 bg-gray-900/95 backdrop-blur z-10 sticky top-0">
          <h2 className="text-lg font-bold text-gray-100 flex items-center gap-2">
            {activeRoom === 'global' ? (
              <>
                <span className="text-gray-500">#</span>
                Global
              </>
            ) : (
               <>
                 <span className="text-blue-500">@</span>
                 {activeUser?.username}
               </>
            )}
          </h2>
        </div>

        {/* Messages List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {messages.length === 0 ? (
             <div className="h-full flex items-center justify-center text-gray-500 flex-col gap-2">
               <p>No messages yet.</p>
               <p className="text-sm">Be the first to say hi!</p>
             </div>
          ) : (
            messages.map((msg, index) => {
              const isMine = msg.sender?._id === user._id;
              // Add simple checks to prevent crash if data structure shape shifts slightly before populated
              const senderName = msg.sender?.username || 'Unknown';
              
              return (
                <div key={msg._id || index} className={clsx("flex flex-col", isMine ? "items-end" : "items-start")}>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs text-gray-400 font-medium">
                      {isMine ? 'You' : senderName}
                    </span>
                    <span className="text-[10px] text-gray-600">
                      {msg.createdAt ? format(new Date(msg.createdAt), 'HH:mm') : ''}
                    </span>
                  </div>
                  <div 
                    className={clsx(
                      "px-4 py-2.5 rounded-2xl max-w-md shadow-sm",
                      isMine 
                        ? "bg-blue-600 text-white rounded-tr-sm" 
                        : "bg-gray-800 text-gray-200 rounded-tl-sm border border-gray-700/50"
                    )}
                  >
                    {msg.content}
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Message Input Container */}
        <div className="p-4 bg-gray-900">
          <form onSubmit={sendMessage} className="relative flex items-center w-full max-w-4xl mx-auto">
            <input
              type="text"
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder={`Message ${activeRoom === 'global' ? '#global' : `@${activeUser?.username}`}...`}
              className="w-full bg-gray-800 border border-gray-700 rounded-full pl-5 pr-12 py-3.5 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all text-sm placeholder-gray-500 text-gray-100"
            />
            <button 
              type="submit"
              disabled={!messageText.trim()}
              className="absolute right-2 p-2 rounded-full bg-blue-600 text-white hover:bg-blue-500 transition-colors disabled:opacity-50 disabled:hover:bg-blue-600"
            >
              <Send size={18} className="ml-0.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ChatLayout;
