import fastifyCors from "@fastify/cors";
import type { FastifyInstance } from "fastify";
import fastifyPlugin from "fastify-plugin";

export default fastifyPlugin(
  async (fastify: FastifyInstance) => {
    // Parse the allowlist once at boot so we can fail loud on misconfiguration.
    // Trim entries and drop empties so " a.com, " doesn't create a phantom "" origin.
    const allowedOrigins = (fastify.config.ALLOWED_ORIGINS || "")
      .split(",")
      .map((o) => o.trim())
      .filter(Boolean);

    // FAIL LOUD: in production an empty allowlist would silently reject every
    // browser origin (every credentialed request 500s with "Not allowed by CORS"),
    // which is easy to miss until users report broken logins. Surface it at boot
    // instead of at request time. Throwing aborts startup so the deploy fails fast
    // rather than serving a broken app.
    if (fastify.config.NODE_ENV === "production" && allowedOrigins.length === 0) {
      fastify.log.error(
        "[cors] ALLOWED_ORIGINS is empty in production — all browser origins would be rejected. " +
          "Set ALLOWED_ORIGINS to a comma-separated list of trusted origins."
      );
      throw new Error("ALLOWED_ORIGINS must be configured in production");
    }

    await fastify.register(fastifyCors, {
      // When credentials: true, origin cannot be "*"
      // Use a function to allow all origins while supporting credentials
      origin: (origin, callback) => {
        // Allow requests with no origin (like mobile apps, Postman, curl)
        if (!origin) {
          callback(null, true);
          return;
        }

        // In production, check against the allowlist parsed above
        if (fastify.config.NODE_ENV === "production") {
          if (allowedOrigins.includes(origin)) {
            callback(null, true);
          } else {
            callback(new Error("Not allowed by CORS"), false);
          }
        } else {
          // In development, allow all origins (localhost, LAN devices, etc.)
          callback(null, true);
        }
      },
      credentials: true,
      allowedHeaders: [
        "Origin",
        "X-Requested-With",
        "Content-Type",
        "Accept",
        "Authorization",
        "x-trace-id",
        "x-posthog-distinct-id",
        "x-posthog-session-id",
      ],
      methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    });
  },
  { name: "cors", dependencies: ["config"] }
);
