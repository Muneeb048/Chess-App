import Redis from 'ioredis';

const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';

interface RedisCache {
  client: Redis | null;
  subscriber: Redis | null;
}

declare global {
  var redisCache: RedisCache | undefined;
}

const cached: RedisCache = global.redisCache || { client: null, subscriber: null };

if (!global.redisCache) {
  global.redisCache = cached;
}

export function getRedisClient(): Redis {
  if (!cached.client) {
    cached.client = new Redis(REDIS_URL);
  }
  return cached.client;
}

export function getRedisSubscriber(): Redis {
  if (!cached.subscriber) {
    cached.subscriber = new Redis(REDIS_URL);
  }
  return cached.subscriber;
}

export async function publishEvent(channel: string, data: object) {
  const client = getRedisClient();
  await client.publish(channel, JSON.stringify(data));
}

export async function setGameState(gameId: string, state: object) {
  const client = getRedisClient();
  await client.set(`game:${gameId}`, JSON.stringify(state), 'EX', 3600); // 1 hour expiry
}

export async function getGameState(gameId: string): Promise<object | null> {
  const client = getRedisClient();
  const data = await client.get(`game:${gameId}`);
  return data ? JSON.parse(data) : null;
}

export default { getRedisClient, getRedisSubscriber, publishEvent, setGameState, getGameState };
