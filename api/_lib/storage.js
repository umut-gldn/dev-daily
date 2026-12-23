import { Redis } from "@upstash/redis";

const memory = new Map();
let redisClient;

export const isStorageConfigured = () =>
  Boolean(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);

// Without Redis settings data stays in memory, which is enough for local development
const getRedis = () => {
  if (!isStorageConfigured()) return null;
  redisClient ??= new Redis({
    url: process.env.KV_REST_API_URL,
    token: process.env.KV_REST_API_TOKEN,
  });
  return redisClient;
};

export const getJson = async (key) => {
  const redis = getRedis();
  if (redis) return redis.get(key);
  return memory.has(key) ? structuredClone(memory.get(key)) : null;
};

export const setJson = async (key, value, ttlSeconds) => {
  const redis = getRedis();
  if (redis) return redis.set(key, value, ttlSeconds ? { ex: ttlSeconds } : undefined);
  memory.set(key, structuredClone(value));
  return "OK";
};

export const updateJson = async (key, updater, ttlSeconds) => {
  const next = updater(await getJson(key));
  await setJson(key, next, ttlSeconds);
  return next;
};

export const acquireLock = async (key, ttlSeconds) => {
  const redis = getRedis();
  if (redis) return (await redis.set(key, "1", { nx: true, ex: ttlSeconds })) === "OK";
  if (memory.has(key)) return false;
  memory.set(key, "1");
  return true;
};

export const releaseLock = async (key) => {
  const redis = getRedis();
  if (redis) await redis.del(key);
  else memory.delete(key);
};

export const clearMemoryStorage = () => memory.clear();
