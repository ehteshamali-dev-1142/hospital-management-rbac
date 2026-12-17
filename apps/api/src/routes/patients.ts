import crypto from "node:crypto";
import { Hono } from "hono";
import { CreatePatientSchema } from "@hms/shared-types";
import { patients } from "../db/repository.js";
import { HttpError } from "../lib/errors.js";
import { parseBody } from "../lib/request.js";
import { requirePermission } from "../middleware/rbac.js";
import type { AppEnv } from "../middleware/types.js";

const MRN_ATTEMPTS = 5;

export const patientRoutes = new Hono<AppEnv>()
  .get("/", requirePermission("patient:read"), async (c) => c.json({ patients: await patients.list() }))
  .post("/", requirePermission("patient:create"), async (c) => {
    const input = await parseBody(c, CreatePatientSchema);
    const year = new Date().getUTCFullYear();

    for (let attempt = 0; attempt < MRN_ATTEMPTS; attempt++) {
      const patient = {
        id: `p-${crypto.randomUUID().slice(0, 8)}`,
        mrn: `MRN-${year}-${crypto.randomInt(1000, 10000)}`,
        ...input,
        createdAt: new Date().toISOString(),
      };
      if (await patients.insert(patient)) return c.json({ patient }, 201);
    }
    throw new HttpError("CONFLICT", "Could not allocate a unique MRN. Try again.");
  });
