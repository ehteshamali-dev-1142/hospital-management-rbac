import type { MiddlewareHandler } from "hono";
import { users } from "../db/repository.js";
import { HttpError } from "../lib/errors.js";
import type { AppEnv } from "./types.js";

export const DEMO_USER_HEADER = "x-demo-user-id";

/**
 * DEMO AUTHENTICATION: trusts the header as the caller's identity. A real
 * deployment would verify a session or token here; nothing downstream changes.
 */
export const authenticate: MiddlewareHandler<AppEnv> = async (c, next) => {
  const userId = c.req.header(DEMO_USER_HEADER);
  if (!userId) throw new HttpError("UNAUTHORIZED", `Provide the ${DEMO_USER_HEADER} header`);

  const user = await users.find(userId);
  if (!user) throw new HttpError("UNAUTHORIZED", "Unknown user");

  c.set("user", user);
  await next();
};
