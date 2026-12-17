import type { Context, Next } from "hono";
import type { Action, AuthUser, Department } from "@hms/shared-types";
import { evaluatePermission, type PolicyContext } from "../shared/permissions.js";

export type AppEnv = {
  Variables: {
    user: AuthUser;
    lastPolicyReason?: string;
  };
};

export function requirePermission(
  action: Action,
  getContext?: (c: Context<AppEnv>) => PolicyContext | Promise<PolicyContext>
) {
  return async (c: Context<AppEnv>, next: Next) => {
    const user = c.get("user");
    if (!user) {
      return c.json({ error: "Unauthorized", reason: "Missing authenticated user" }, 401);
    }

    const extraContext = getContext ? await getContext(c) : {};
    const decision = evaluatePermission(user, action, extraContext);
    c.set("lastPolicyReason", decision.reason);

    if (!decision.allowed) {
      return c.json(
        {
          error: "Forbidden",
          action,
          role: user.role,
          department: user.department,
          reason: decision.reason,
        },
        403
      );
    }

    await next();
  };
}

export function requireDepartment(...departments: Department[]) {
  return async (c: Context<AppEnv>, next: Next) => {
    const user = c.get("user");
    if (!user) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    if (user.role === "SYSTEM_ADMIN" || departments.includes(user.department)) {
      await next();
      return;
    }
    return c.json(
      {
        error: "Forbidden",
        reason: `Action restricted to departments [${departments.join(", ")}]; user is in ${user.department}`,
      },
      403
    );
  };
}
