import type { Context, Next } from "hono";
import { users } from "../db/repository.js";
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

  const user = await users.find(userId);
  if (!user) {
    return c.json({ error: "Unauthorized", reason: `Unknown user id: ${userId}` }, 401);
  }

  c.set("user", user);
  await next();
}
