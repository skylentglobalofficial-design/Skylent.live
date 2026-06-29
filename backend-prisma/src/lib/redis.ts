import { Redis } from "ioredis";

let redisClient: Redis | null = null;

export function getRedis() {
  if (!process.env.REDIS_URL) {
    return null;
  }

  if (!redisClient) {
    redisClient = new Redis(process.env.REDIS_URL, {
      enableOfflineQueue: false,
      maxRetriesPerRequest: 1,
    });

    redisClient.on("error", (error: Error) => {
      console.error("Redis error:", error.message);
    });
  }

  return redisClient;
}

export async function getCachedJson<T>(key: string): Promise<T | null> {
  const redis = getRedis();
  if (!redis) {
    return null;
  }

  try {
    const value = await redis.get(key);
    return value ? (JSON.parse(value) as T) : null;
  } catch (error) {
    console.error("Redis cache read failed:", error instanceof Error ? error.message : error);
    return null;
  }
}

export async function setCachedJson(key: string, value: unknown, ttlSeconds: number) {
  const redis = getRedis();
  if (!redis) {
    return;
  }

  try {
    await redis.set(key, JSON.stringify(value), "EX", ttlSeconds);
  } catch (error) {
    console.error("Redis cache write failed:", error instanceof Error ? error.message : error);
  }
}

export async function checkRedisHealth() {
  const redis = getRedis();
  if (!redis) {
    return { configured: false, healthy: true };
  }

  try {
    const result = await redis.ping();
    return { configured: true, healthy: result === "PONG" };
  } catch {
    return { configured: true, healthy: false };
  }
}
