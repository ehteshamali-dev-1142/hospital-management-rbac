import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { cors } from "hono/cors";
import { env } from "./config/env.js";
import { ensureDatabase } from "./db/ready.js";
import { users } from "./db/repository.js";
import { HttpError, notFound } from "./lib/errors.js";
import { auditDecisions } from "./middleware/audit.js";
import { authenticate, DEMO_USER_HEADER } from "./middleware/auth.js";
import type { AppEnv } from "./middleware/types.js";
import { auditRoutes } from "./routes/audit.js";
import { claimRoutes } from "./routes/claims.js";
import { encounterRoutes } from "./routes/encounters.js";
import { orderRoutes } from "./routes/orders.js";
import { patientRoutes } from "./routes/patients.js";

const MAX_BODY_BYTES = 32 * 1024;

/** Builds the HTTP app without opening a port or touching the schema. */
export function createApp() {
  const app = new Hono<AppEnv>();

  app.use("/*", cors({ origin: env.CORS_ORIGINS, allowHeaders: ["Content-Type", DEMO_USER_HEADER] }));
  app.use(
    "/*",
    bodyLimit({
      maxSize: MAX_BODY_BYTES,
      onError: () => {
        throw new HttpError("PAYLOAD_TOO_LARGE", "Request body is too large");
      },
    })
  );

  app.onError((err, c) => {
    if (err instanceof HttpError) return c.json({ error: err.body }, err.status);
    console.error(err);
    return c.json({ error: { code: "INTERNAL", message: "Internal server error" } }, 500);
  });
  app.notFound(() => {
    throw notFound("Route");
  });

  app.use("/api/*", async (_c, next) => {
    await ensureDatabase();
    await next();
  });

  // Public
  app.get("/health", (c) => c.json({ status: "ok", service: "hms-api", timestamp: new Date().toISOString() }));
  app.get("/api/auth/personas", async (c) => c.json({ users: await users.list() }));

  // Authenticated, with every permission decision audited
  const api = new Hono<AppEnv>();
  api.use("/*", authenticate, auditDecisions);
  api.get("/me", (c) => c.json({ user: c.get("user") }));
  api.route("/patients", patientRoutes);
  api.route("/encounters", encounterRoutes);
  api.route("/orders", orderRoutes);
  api.route("/claims", claimRoutes);
  api.route("/audit", auditRoutes);
  app.route("/api", api);

  return app;
}
