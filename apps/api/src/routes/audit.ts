import { Hono } from "hono";
import { auditLogs } from "../db/repository.js";
import { requirePermission } from "../middleware/rbac.js";
import type { AppEnv } from "../middleware/types.js";

const PAGE_SIZE = 100;

export const auditRoutes = new Hono<AppEnv>().get("/", requirePermission("audit:read"), async (c) =>
  c.json({ auditLogs: await auditLogs.latest(PAGE_SIZE) })
);
