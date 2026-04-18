const User = require('../models/User');
const Message = require('../models/Message');
const { pubClient } = require('../config/redis');

// HLD: Fetch only necessary user fields and merge with fast Redis Cache for presence
const getUsers = async (req, res) => {
  try {
    const users = await User.find({ _id: { $ne: req.user._id } }).select('-password -createdAt -updatedAt').lean();
    
    // HLD: Query Redis instead of DB for presence check
    const onlineIds = await pubClient.smembers('online_users');
    
    const usersWithPresence = users.map(u => ({
      ...u,
      status: onlineIds.includes(u._id.toString()) ? 'online' : 'offline'
    }));

    res.json(usersWithPresence);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching users' });
  }
};

// HLD: Fetch paginated or limited history using the compound index we created
const getMessageHistory = async (req, res) => {
  const { roomId } = req.params;
  try {
    const messages = await Message.find({ room: roomId })
      .populate('sender', 'username email')
      .sort({ createdAt: 1 }) // Sort oldest first for chat UI
      .limit(100); // HLD: Limit to prevent massive payload

    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching history' });
  }
};

module.exports = { getUsers, getMessageHistory };
