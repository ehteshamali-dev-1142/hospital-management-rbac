import { Hono } from "hono";
import { CLAIM_TRANSITIONS, UpdateClaimStatusSchema } from "@hms/shared-types";
import { claims } from "../db/repository.js";
import { concurrentChange, notFound } from "../lib/errors.js";
import { parseBody } from "../lib/request.js";
import { assertTransition } from "../lib/transition.js";
import { requirePermission } from "../middleware/rbac.js";
import type { AppEnv } from "../middleware/types.js";

export const claimRoutes = new Hono<AppEnv>()
  .get("/", requirePermission("billing:read"), async (c) => c.json({ claims: await claims.list() }))
  .patch("/:id/status", requirePermission("billing:update_status"), async (c) => {
    const claim = await claims.find(c.req.param("id"));
    if (!claim) throw notFound("Claim");

    const { status } = await parseBody(c, UpdateClaimStatusSchema);
    assertTransition(CLAIM_TRANSITIONS, claim.status, status);

    const updated = await claims.updateStatus(claim.id, claim.status, status);
    if (!updated) throw concurrentChange();
    return c.json({ claim: updated });
  });
