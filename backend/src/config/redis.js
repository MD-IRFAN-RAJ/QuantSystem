import Redis from 'ioredis';
import { env } from './env.js';
import { logger } from './logger.js';

export const redisClient = new Redis({
  host: env.redis.host,
  port: env.redis.port,
  password: env.redis.password || undefined,
  lazyConnect: true,
  maxRetriesPerRequest: 2,
  retryStrategy: (times) => Math.min(times * 100, 1000)
});

redisClient.on('error', (err) => {
  logger.error('Redis error', { message: err.message });
});

export async function connectRedis() {
  if (redisClient.status !== 'ready') {
    await redisClient.connect();
    logger.info('Redis connected');
  }
}
