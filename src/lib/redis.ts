import { Redis } from "@upstash/redis";

const redisUrl =
  process.env.KV_REST_API_URL ||
  process.env.UPSTASH_REDIS_REST_URL ||
  process.env.STORAGE_REST_API_URL;

const redisToken =
  process.env.KV_REST_API_TOKEN ||
  process.env.UPSTASH_REDIS_REST_TOKEN ||
  process.env.STORAGE_REST_API_TOKEN;

export const redis: Redis | null =
  redisUrl && redisToken && redisUrl.startsWith("http")
    ? new Redis({ url: redisUrl, token: redisToken })
    : null;

export const isRedisConfigured: boolean = redis !== null;

export const TELEMETRY_KEY = "latest_telemetry";
export const SEISMICITY_KEY = "latest_seismicity";
export const SEISMICITY_LOCK_KEY = "seismicity_refresh_lock";
