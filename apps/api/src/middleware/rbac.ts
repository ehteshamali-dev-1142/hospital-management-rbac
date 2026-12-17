import type { Context, MiddlewareHandler } from "hono";
import type { Action } from "@hms/shared-types";
import { HttpError } from "../lib/errors.js";
import { evaluatePermission, type PolicyContext } from "../policy.js";
import type { AppEnv } from "./types.js";

/** Refuses the request with a 403 unless the policy allows this user the action. */
export function requirePermission(
  action: Action,
  getContext?: (c: Context<AppEnv>) => Promise<PolicyContext>
): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const decision = evaluatePermission(c.get("user"), action, await getContext?.(c));
    c.set("policy", { permission: action, ...decision });

    if (!decision.allowed) throw new HttpError("FORBIDDEN", decision.reason, { action });
    await next();
  };
}
