import fastifyRateLimit from "@fastify/rate-limit";
import type { FastifyInstance } from "fastify";
import fastifyPlugin from "fastify-plugin";

/**
 * Rate limit configuration
 *
 * Configure via environment variables:
 * - RATE_LIMIT_MAX: Maximum requests per window (default: 100)
 * - RATE_LIMIT_WINDOW_MS: Time window in milliseconds (default: 60000 = 1 minute)
 */
const RATE_LIMIT_CONFIG = {
  max: parseInt(process.env.RATE_LIMIT_MAX || "100", 10),
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || "60000", 10),
} as const;

/**
 * This plugins adds support for rate limiting
 *
 * @see https://github.com/fastify/fastify-rate-limit
 */
export default fastifyPlugin(async (fastify: FastifyInstance) => {
  await fastify.register(fastifyRateLimit, {
    // Apply a baseline limit to EVERY route by default. A reviewer-friendly
    // starter template should be safe out of the box: `global: false` means the
    // limiter does nothing until each route opts in, which is easy to forget and
    // leaves the whole API unthrottled. With `global: true` every route gets the
    // RATE_LIMIT_MAX/RATE_LIMIT_WINDOW_MS baseline; individual routes can still
    // tighten or relax it via their own `config.rateLimit`, and hot oRPC
    // procedures can layer the stricter per-procedure limiter in middleware/.
    global: true,
    max: RATE_LIMIT_CONFIG.max,
    timeWindow: RATE_LIMIT_CONFIG.windowMs,
    allowList: [],
    // Key by request.ip, which Fastify derives correctly from X-Forwarded-For
    // ONLY when `trustProxy` is enabled on the server. Never parse the header
    // manually — that is trivially spoofable. This is Fastify's default keyer;
    // we set it explicitly to document the trustProxy dependency.
    keyGenerator: (request) => request.ip,
  });
});
