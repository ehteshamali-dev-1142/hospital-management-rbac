import crypto from "node:crypto";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { serve } from "@hono/node-server";
import { z } from "zod";
import {
  ClaimStatusSchema,
  DepartmentSchema,
  EncounterStatusSchema,
  OrderStatusSchema,
} from "@hms/shared-types";
import { env } from "./config/env.js";
import { isLocalDatabase } from "./db/client.js";
import { auditLogs, claims, encounters, orders, patients, users } from "./db/repository.js";
import { migrate } from "./db/schema.js";
import { seedIfEmpty } from "./db/seed.js";
import { authMiddleware } from "./middleware/auth.js";
import { auditMiddleware } from "./middleware/audit.js";
import { requirePermission, type AppEnv } from "./middleware/rbac.js";
import {
  CLAIM_TRANSITIONS,
  ENCOUNTER_TRANSITIONS,
  ORDER_TRANSITIONS,
  canTransition,
} from "./shared/state-machines.js";

const app = new Hono<AppEnv>();

app.use("/*", cors());

app.onError((err, c) => {
  console.error(err);
  return c.json({ error: "Internal server error" }, 500);
});

const conflict = { error: "Record was changed by another request. Refresh and try again." };

// Public routes
app.get("/health", (c) =>
  c.json({ status: "ok", service: "hms-api", timestamp: new Date().toISOString() })
);

app.get("/api/auth/personas", async (c) => c.json({ users: await users.list() }));

// Protected API routes (Auth + Audit)
const api = new Hono<AppEnv>();
api.use("/*", authMiddleware, auditMiddleware);

api.get("/me", (c) => c.json({ user: c.get("user") }));

// --- Patients ---
api.get("/patients", requirePermission("patient:read"), async (c) =>
  c.json({ patients: await patients.list() })
);

api.post("/patients", requirePermission("patient:create"), async (c) => {
  const schema = z.object({
    firstName: z.string().min(1),
    lastName: z.string().min(1),
    dob: z.string().min(1),
    phone: z.string().min(1),
    insuranceProvider: z.string().optional(),
    policyNumber: z.string().optional(),
    allergies: z.array(z.string()).default([]),
  });
  const parsed = schema.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400);

  for (let attempt = 0; attempt < 5; attempt++) {
    const patient = {
      id: `p-${crypto.randomUUID().slice(0, 8)}`,
      mrn: `MRN-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      ...parsed.data,
      createdAt: new Date().toISOString(),
    };
    if (await patients.insert(patient)) return c.json({ patient }, 201);
  }
  return c.json({ error: "Could not allocate a unique MRN. Try again." }, 409);
});

// --- Encounters ---
api.get("/encounters", requirePermission("encounter:read"), async (c) =>
  c.json({ encounters: await encounters.list() })
);

api.post("/encounters", requirePermission("encounter:create"), async (c) => {
  const schema = z.object({
    patientId: z.string().min(1),
    department: DepartmentSchema,
    notes: z.string().default(""),
  });
  const parsed = schema.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400);

  if (!(await patients.find(parsed.data.patientId))) return c.json({ error: "Patient not found" }, 404);

  const now = new Date().toISOString();
  const encounter = {
    id: `e-${crypto.randomUUID().slice(0, 8)}`,
    patientId: parsed.data.patientId,
    department: parsed.data.department,
    status: "CHECKED_IN" as const,
    notes: parsed.data.notes,
    diagnosisCodes: [],
    createdAt: now,
    updatedAt: now,
  };
  await encounters.insert(encounter);
  return c.json({ encounter }, 201);
});

api.patch(
  "/encounters/:id/status",
  requirePermission("encounter:update"),
  async (c) => {
    const id = c.req.param("id") ?? "";
    const encounter = await encounters.find(id);
    if (!encounter) return c.json({ error: "Encounter not found" }, 404);

    const parsed = z.object({ status: EncounterStatusSchema }).safeParse(await c.req.json());
    if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400);

    if (!canTransition(ENCOUNTER_TRANSITIONS, encounter.status, parsed.data.status)) {
      return c.json(
        {
          error: "Invalid state transition",
          from: encounter.status,
          to: parsed.data.status,
        },
        409
      );
    }

    const updated = await encounters.updateStatus(id, encounter.status, parsed.data.status);
    if (!updated) return c.json(conflict, 409);
    return c.json({ encounter: updated });
  }
);

// --- Orders (Lab / Imaging / Pharmacy) ---
api.get("/orders", requirePermission("order:read"), async (c) =>
  c.json({ orders: await orders.list() })
);

api.patch(
  "/orders/:id/fulfill",
  requirePermission("order:lab:fulfill", async (c) => {
    const order = await orders.find(c.req.param("id") ?? "");
    return { orderType: order?.type };
  }),
  async (c) => {
    const order = await orders.find(c.req.param("id") ?? "");
    if (!order) return c.json({ error: "Order not found" }, 404);

    const parsed = z
      .object({
        status: OrderStatusSchema,
        resultOrDispenseNote: z.string().min(1),
      })
      .safeParse(await c.req.json());
    if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400);

    if (!canTransition(ORDER_TRANSITIONS, order.status, parsed.data.status)) {
      return c.json({ error: "Invalid order state transition" }, 409);
    }

    const updated = await orders.fulfill(
      order.id,
      order.status,
      parsed.data.status,
      parsed.data.resultOrDispenseNote,
      c.get("user").id
    );
    if (!updated) return c.json(conflict, 409);
    return c.json({ order: updated });
  }
);

api.patch(
  "/orders/:id/dispense",
  requirePermission("order:rx:dispense", async (c) => {
    const order = await orders.find(c.req.param("id") ?? "");
    return { orderType: order?.type };
  }),
  async (c) => {
    const order = await orders.find(c.req.param("id") ?? "");
    if (!order) return c.json({ error: "Order not found" }, 404);

    const parsed = z
      .object({ resultOrDispenseNote: z.string().min(1) })
      .safeParse(await c.req.json());
    if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400);

    if (!canTransition(ORDER_TRANSITIONS, order.status, "COMPLETED")) {
      return c.json({ error: "Invalid order state transition" }, 409);
    }

    const updated = await orders.fulfill(
      order.id,
      order.status,
      "COMPLETED",
      parsed.data.resultOrDispenseNote,
      c.get("user").id
    );
    if (!updated) return c.json(conflict, 409);
    return c.json({ order: updated });
  }
);

// --- Billing & Claims ---
api.get("/claims", requirePermission("billing:read"), async (c) =>
  c.json({ claims: await claims.list() })
);

api.patch(
  "/claims/:id/status",
  requirePermission("billing:update_status"),
  async (c) => {
    const claim = await claims.find(c.req.param("id") ?? "");
    if (!claim) return c.json({ error: "Claim not found" }, 404);

    const parsed = z.object({ status: ClaimStatusSchema }).safeParse(await c.req.json());
    if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400);

    if (!canTransition(CLAIM_TRANSITIONS, claim.status, parsed.data.status)) {
      return c.json(
        {
          error: "Invalid claim state transition",
          from: claim.status,
          to: parsed.data.status,
        },
        409
      );
    }

    const updated = await claims.updateStatus(claim.id, claim.status, parsed.data.status);
    if (!updated) return c.json(conflict, 409);
    return c.json({ claim: updated });
  }
);

// --- Audit Logs ---
api.get("/audit", requirePermission("audit:read"), async (c) =>
  c.json({ auditLogs: await auditLogs.latest(100) })
);

app.route("/api", api);

async function main() {
  await migrate();
  await seedIfEmpty();
  serve({ fetch: app.fetch, port: env.PORT }, (info) => {
    console.log(`HMS Hono API running at http://localhost:${info.port}`);
    console.log(
      isLocalDatabase
        ? "Database: local file (set TURSO_DATABASE_URL to use Turso)"
        : "Database: Turso"
    );
  });
}

main().catch((err) => {
  console.error("Failed to start the HMS API:", err);
  process.exit(1);
});
