import type { Context, Next } from "hono";
import { db } from "../db/turbodb/store.js";
import type { AppEnv } from "./rbac.js";

export async function authMiddleware(c: Context<AppEnv>, next: Next) {
  const userId =
    c.req.header("x-demo-user-id") ||
    c.req.header("authorization")?.replace(/^Bearer\s+/i, "").trim();

  if (!userId) {
    return c.json(
      { error: "Unauthorized", reason: "Provide x-demo-user-id or Authorization header" },
      401
    );
  }

  const user = db.data.users.find((u) => u.id === userId);
  if (!user) {
    return c.json({ error: "Unauthorized", reason: `Unknown user id: ${userId}` }, 401);
  }

  c.set("user", user);
  await next();
}
