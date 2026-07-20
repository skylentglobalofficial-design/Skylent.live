import rateLimit, { type Options } from "express-rate-limit";
import { RedisStore, type RedisReply } from "rate-limit-redis";
import { apiRateLimitMax, authRateLimitMax, importRateLimitMax } from "../config/env.js";
import { getRedis } from "./redis.js";

type RateLimiterConfig = Partial<Options> & {
  prefix: string;
};

function createLimiter(config: RateLimiterConfig) {
  const redis = getRedis();
  const { prefix, ...rateLimitConfig } = config;

  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
      status: 429,
      code: "RATE_LIMITED",
      message: "Too many requests. Please try again later.",
    },
    ...(redis && {
      passOnStoreError: true,
      store: new RedisStore({
        prefix,
        sendCommand: (command: string, ...args: string[]) =>
          redis.call(command, ...args) as Promise<RedisReply>,
      }),
    }),
    ...rateLimitConfig,
  });
}

export const apiRateLimiter = createLimiter({
  prefix: "rate-limit:api:",
  windowMs: 15 * 60 * 1000,
  limit: apiRateLimitMax,
});

export const authRateLimiter = createLimiter({
  prefix: "rate-limit:auth:",
  windowMs: 15 * 60 * 1000,
  limit: authRateLimitMax,
  skipSuccessfulRequests: true,
});

export const importRateLimiter = createLimiter({
  prefix: "rate-limit:import:",
  windowMs: 60 * 60 * 1000,
  limit: importRateLimitMax,
});
