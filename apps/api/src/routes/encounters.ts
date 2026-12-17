import crypto from "node:crypto";
import { Hono } from "hono";
import {
  CreateEncounterSchema,
  ENCOUNTER_TRANSITIONS,
  UpdateEncounterStatusSchema,
  type Encounter,
} from "@hms/shared-types";
import { encounters, patients } from "../db/repository.js";
import { concurrentChange, notFound } from "../lib/errors.js";
import { parseBody } from "../lib/request.js";
import { assertTransition } from "../lib/transition.js";
import { requirePermission } from "../middleware/rbac.js";
import type { AppEnv } from "../middleware/types.js";

export const encounterRoutes = new Hono<AppEnv>()
  .get("/", requirePermission("encounter:read"), async (c) => c.json({ encounters: await encounters.list() }))
  .post("/", requirePermission("encounter:create"), async (c) => {
    const input = await parseBody(c, CreateEncounterSchema);
    if (!(await patients.find(input.patientId))) throw notFound("Patient");

    const now = new Date().toISOString();
    const encounter: Encounter = {
      id: `e-${crypto.randomUUID().slice(0, 8)}`,
      ...input,
      status: "CHECKED_IN",
      diagnosisCodes: [],
      createdAt: now,
      updatedAt: now,
    };
    await encounters.insert(encounter);
    return c.json({ encounter }, 201);
  })
  .patch("/:id/status", requirePermission("encounter:update"), async (c) => {
    const encounter = await encounters.find(c.req.param("id"));
    if (!encounter) throw notFound("Encounter");

    const { status } = await parseBody(c, UpdateEncounterStatusSchema);
    assertTransition(ENCOUNTER_TRANSITIONS, encounter.status, status);

    const updated = await encounters.updateStatus(encounter.id, encounter.status, status);
    if (!updated) throw concurrentChange();
    return c.json({ encounter: updated });
  });
