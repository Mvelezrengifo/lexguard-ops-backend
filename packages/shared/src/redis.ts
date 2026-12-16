import { Redis } from 'ioredis';

const redisUrl = process.env.REDIS_URL || process.env.UPSTASH_REDIS_REST_URL;

if (!redisUrl) {
  throw new Error('REDIS_URL o UPSTASH_REDIS_REST_URL no está definida en las variables de entorno');
}

export const redis = new Redis(redisUrl, {
  maxRetriesPerRequest: null,
  retryStrategy: (times: number) => {
    return Math.min(times * 100, 3000);
  },
});

redis.on('error', (err: Error) => {
  console.error('[Redis] Error de conexión:', err.message);
});

redis.on('connect', () => {
  console.log('[Redis] Conectado exitosamente a Redis');
});