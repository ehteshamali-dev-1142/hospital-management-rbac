import crypto from "node:crypto";
import type { MiddlewareHandler } from "hono";
import { auditLogs } from "../db/repository.js";
import type { AppEnv } from "./types.js";

/**
 * Writes one entry for every RBAC decision. `allowed` is the decision itself;
 * `statusCode` says how the request ended, so an allowed request that hit a
 * 409 is not reported as a denial.
 */
export const auditDecisions: MiddlewareHandler<AppEnv> = async (c, next) => {
  await next();

  const policy = c.get("policy");
  if (!policy) return;
  const user = c.get("user");

  try {
    await auditLogs.append({
      id: crypto.randomUUID(),
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      actorDepartment: user.department,
      action: `${c.req.method} ${c.req.path}`,
      resourceType: c.req.path.split("/")[2] ?? "system",
      resourceId: c.req.param("id"),
      permission: policy.permission,
      allowed: policy.allowed,
      reason: policy.reason,
      statusCode: c.res.status,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    // The request has already been carried out; failing it now would tell the
    // client it did not happen. See docs/ARCHITECTURE.md.
    console.error("Audit write failed", err);
  }
};
