const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    room: {
      type: String, // Can be a room ID or a 1:1 chat ID
      required: true,
      index: true, // HLD: Indexing the room is crucial for fast retrieval of chat history
    },
    content: {
      type: String,
      required: true,
    },
    messageType: {
      type: String,
      enum: ['text', 'image', 'system'],
      default: 'text',
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    // HLD: Sequence numbers help guarantee order if timestamps collide
    sequenceId: {
        type: Number,
        default: 0
    }
  },
  {
    timestamps: true,
  }
);

// HLD: Compound index to quickly fetch the latest messages in a specific room
messageSchema.index({ room: 1, createdAt: -1 });

const Message = mongoose.model('Message', messageSchema);
module.exports = Message;
