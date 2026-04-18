const { createAdapter } = require('@socket.io/redis-adapter');
const Redis = require('ioredis');

const pubClient = new Redis({
  host: process.env.REDIS_HOST || '127.0.0.1',
  port: process.env.REDIS_PORT || 6379,
});

const subClient = pubClient.duplicate();

const initRedisAdapter = (io) => {
  // HLD: This adapter is crucial for horizontal scaling. 
  // It ensures WebSocket messages are distributed across ALL running server instances.
  io.adapter(createAdapter(pubClient, subClient));
  console.log('Redis Adapter for Socket.IO Initialized');
};

module.exports = { pubClient, subClient, initRedisAdapter };
