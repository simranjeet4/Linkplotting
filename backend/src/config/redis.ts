import { Redis, RedisOptions } from 'ioredis';
import { config } from './index';

export const redisConnectionOptions: RedisOptions = {
  maxRetriesPerRequest: null, // Required by BullMQ
  enableReadyCheck: false,
  reconnectOnError: (err) => {
    if (err.message.includes('READONLY')) {
      return true;
    }
    return false;
  },
  retryStrategy: (times) => {
    // Stop retrying after 5 attempts in local dev if Redis is not present
    if (times > 5) {
      if (config.isDevelopment) {
        console.warn('[Redis] Max reconnect attempts reached. Redis features will be degraded.');
      }
      return null;
    }
    return Math.min(times * 500, 2000);
  },
};

// Primary Redis instance for caching and pub/sub
export const redis = new Redis(config.redis.url, redisConnectionOptions);

redis.on('ready', () => {
  if (config.isDevelopment) {
    console.log('[Redis] Connection established and ready.');
  }
});

redis.on('error', (err) => {
  // Suppress repetitive ECONNREFUSED spam in dev
  if (config.isDevelopment && (err as any).code === 'ECONNREFUSED') {
    return;
  }
  console.error('[Redis] Connection error:', err.message);
});

export const closeRedis = async () => {
  try {
    await redis.quit();
  } catch {}
};

export default redis;
