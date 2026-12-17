import crypto from "node:crypto";
import type { Context, Next } from "hono";
import { auditLogs } from "../db/repository.js";
import type { AppEnv } from "./rbac.js";

export async function auditMiddleware(c: Context<AppEnv>, next: Next) {
  await next();

  const user = c.get("user");
  if (!user) return;

  const status = c.res.status;
  await auditLogs.append({
    id: crypto.randomUUID(),
    actorId: user.id,
    actorRole: user.role,
    actorDepartment: user.department,
    action: `${c.req.method} ${c.req.path}`,
    resourceType: c.req.path.split("/")[2] ?? "system",
    resourceId: c.req.param("id"),
    allowed: status < 400,
    reason: c.get("lastPolicyReason") ?? `HTTP ${status}`,
    timestamp: new Date().toISOString(),
  });
}
