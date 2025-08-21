import { Redis } from 'ioredis';

export const ioRedis = new Redis(process.env.REDIS_URL!, {
  maxRetriesPerRequest: null,
  connectTimeout: 10000,
  enableOfflineQueue: false,
  retryStrategy: function (times: number) {
    return Math.max(Math.min(Math.exp(times), 20000), 1000);
  },
});
