/**
 * oRPC-level per-procedure rate limiting middleware.
 *
 * The global @fastify/rate-limit plugin (see plugins/rate-limit.ts) applies one
 * baseline limit to every HTTP route. This middleware layers STRICTER, per-
 * procedure limits on sensitive oRPC procedures (login, invites, join codes,
 * anything brute-forceable) using a sliding-window counter.
 *
 * Store: in-memory Map by default; opt into a shared Redis counter by setting
 * REDIS_URL (see below). ioredis is imported lazily via a string specifier so it
 * is NOT a hard dependency — the template builds and runs without it installed.
 *
 * Match the middleware shape used elsewhere in this folder (tenant.ts / rbac.ts):
 * factories return `os.middleware(...)` and throw `ORPCError`.
 */

import { ORPCError, os } from "@orpc/server";

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const MAX_STORE_SIZE = 50_000;
const store = new Map<string, RateLimitEntry>();

// Periodically evict expired entries so the Map can't grow unbounded. unref() so
// this timer never keeps the process alive on shutdown.
setInterval(
  () => {
    const now = Date.now();
    for (const [key, entry] of store) {
      if (now >= entry.resetAt) store.delete(key);
    }
  },
  5 * 60 * 1000
).unref();

// Hard cap on Map size as a backstop against a flood of unique keys. Removes
// expired entries first, then the oldest, until back under the cap.
function evictIfNeeded() {
  if (store.size <= MAX_STORE_SIZE) return;
  const now = Date.now();
  for (const [key, entry] of store) {
    if (now >= entry.resetAt) store.delete(key);
  }
  if (store.size > MAX_STORE_SIZE) {
    const oldest = [...store.entries()].sort((a, b) => a[1].resetAt - b[1].resetAt);
    const toRemove = store.size - MAX_STORE_SIZE + 1000; // extra headroom
    for (let i = 0; i < toRemove && i < oldest.length; i++) store.delete(oldest[i]![0]);
  }
}

// ── Optional shared (Redis) counter for horizontal scaling ───────────────────
// The in-memory store is per-instance: behind N instances an attacker gets N×
// each limit. Set REDIS_URL to enforce one shared atomic counter across all
// instances. ioredis is a deploy-time dep (`pnpm add ioredis`) only when used.
if (process.env.NODE_ENV === "production" && !process.env.REDIS_URL) {
  console.warn(
    "[rate-limit] REDIS_URL is not set — oRPC rate limits are per-instance and " +
      "NOT shared across horizontally-scaled instances."
  );
}

// Typed as `any` because ioredis may not be installed (no types available).
/* eslint-disable @typescript-eslint/no-explicit-any */
let redisClient: any = null;
let redisInitTried = false;
async function getRedis(): Promise<any> {
  if (redisInitTried) return redisClient;
  redisInitTried = true;
  const url = process.env.REDIS_URL;
  if (!url) return null;
  try {
    const spec = "ioredis" as string; // string specifier avoids a compile-time dep
    const mod = await import(spec).catch(() => null);
    if (!mod) return null;
    const Redis = mod.default ?? mod;
    redisClient = new Redis(url, { maxRetriesPerRequest: 2, enableOfflineQueue: false });
    redisClient.on("error", (e: Error) => console.error("[rate-limit] redis error:", e.message));
    return redisClient;
  } catch (e) {
    console.error("[rate-limit] redis init failed; using in-memory:", e);
    return null;
  }
}
/* eslint-enable @typescript-eslint/no-explicit-any */

// Increment the counter for `key`; return true if the request is OVER the limit.
async function hitAndCheck(key: string, max: number, windowMs: number): Promise<boolean> {
  const redis = await getRedis();
  if (redis) {
    try {
      const count: number = await redis.incr(key);
      if (count === 1) await redis.pexpire(key, windowMs);
      return count > max;
    } catch {
      // transient redis failure — fall through to the in-memory store
    }
  }
  evictIfNeeded();
  const now = Date.now();
  const entry = store.get(key);
  if (entry && now < entry.resetAt) {
    if (entry.count >= max) return true;
    entry.count++;
    return false;
  }
  store.set(key, { count: 1, resetAt: now + windowMs });
  return false;
}

// The oRPC context in app.ts carries `headers`; authMiddleware adds `user`. IP is
// read defensively from `clientIp`/`request.ip` if the context provides them (add
// `clientIp: req.ip` to the oRPC context in app.ts to make IP keying effective).
type LimitCtx = { user?: { id?: string }; clientIp?: string; request?: { ip?: string } };
const ipOf = (ctx: LimitCtx) => ctx?.clientIp ?? ctx?.request?.ip ?? "unknown";

/**
 * Per-procedure limiter for AUTHENTICATED routes. Place AFTER authMiddleware.
 *
 * SECURITY: keyed by BOTH userId AND ip — both counters must pass. Keying by
 * userId alone lets an attacker with many accounts bypass the limit by rotating
 * accounts; adding the IP caps abuse per source.
 */
export function createRateLimitMiddleware(max: number, windowMs: number, keyPrefix: string) {
  return os.middleware(async ({ context, next }) => {
    const ctx = context as unknown as LimitCtx;
    const userId = ctx?.user?.id ?? "anon";
    const ip = ipOf(ctx);
    if (
      (await hitAndCheck(`${keyPrefix}:u:${userId}`, max, windowMs)) ||
      (await hitAndCheck(`${keyPrefix}:ip:${ip}`, max, windowMs))
    ) {
      throw new ORPCError("TOO_MANY_REQUESTS", {
        message: "Too many requests. Please try again later.",
      });
    }
    return next({ context: context as object });
  });
}

/**
 * IP-only limiter for PUBLIC (unauthenticated) procedures. Never parse
 * X-Forwarded-For manually — rely on `clientIp` set from Fastify's req.ip.
 */
export function createPublicRateLimitMiddleware(max: number, windowMs: number, keyPrefix: string) {
  return os.middleware(async ({ context, next }) => {
    const ctx = context as unknown as LimitCtx;
    if (await hitAndCheck(`${keyPrefix}:ip:${ipOf(ctx)}`, max, windowMs)) {
      throw new ORPCError("TOO_MANY_REQUESTS", {
        message: "Too many requests. Please try again later.",
      });
    }
    return next({ context: context as object });
  });
}
