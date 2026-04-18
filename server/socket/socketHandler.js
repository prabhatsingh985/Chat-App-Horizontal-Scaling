const { protectSocket } = require('../middleware/socketAuth');
const Message = require('../models/Message');
const User = require('../models/User');
const { pubClient } = require('../config/redis');

const socketHandler = (io) => {
  // Use middleware to authenticate socket connections
  io.use(protectSocket);

  io.on('connection', async (socket) => {
    console.log(`User Connected: ${socket.user.username} (${socket.id})`);
    
    // Auto-join a personal room for 1:1 message routing
    socket.join(socket.user._id.toString());
    
    // HLD: Update user presence to 'online' in Redis In-Memory Set
    await pubClient.sadd('online_users', socket.user._id.toString());
    io.emit('user-status', { userId: socket.user._id, isOnline: true });

    // Join a specific room (e.g., 'global')
    socket.on('join-room', (room) => {
      socket.join(room);
      console.log(`User ${socket.user.username} joined room: ${room}`);
    });

    // Handle sending messages
    socket.on('send-message', async (data) => {
      const { room, content } = data;
      
      try {
        // HLD: Persist message to DB (Async operation)
        const newMessage = await Message.create({
          sender: socket.user._id,
          room: room, // Stores e.g. "userId1_userId2" or "global"
          content: content,
        });

        const popultedMessage = await Message.findById(newMessage._id).populate('sender', 'username email');

        // HLD: Broadcast message to the specific room/users
        if (room !== 'global' && room.includes('_')) {
           // It's a 1:1 chat, route directly to the two users' personal rooms
           const [u1, u2] = room.split('_');
           io.to(u1).to(u2).emit('receive-message', popultedMessage);
        } else {
           // It's a group room like 'global'
           io.to(room).emit('receive-message', popultedMessage);
        }
      } catch (error) {
        console.error('Error saving message:', error);
        socket.emit('error', 'Message delivery failed');
      }
    });

    socket.on('disconnect', async () => {
      console.log(`User Disconnected: ${socket.user.username} (${socket.id})`);
      // HLD: Update presence to 'offline' in Redis
      await pubClient.srem('online_users', socket.user._id.toString());
      io.emit('user-status', { userId: socket.user._id, isOnline: false, lastSeen: new Date() });
    });
  });
};

module.exports = socketHandler;
