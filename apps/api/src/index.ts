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
import { db } from "./db/turbodb/store.js";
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

seedIfEmpty();

const app = new Hono<AppEnv>();

app.use("/*", cors());

// Public routes
app.get("/health", (c) =>
  c.json({ status: "ok", service: "hms-api", timestamp: new Date().toISOString() })
);

app.get("/api/auth/personas", (c) =>
  c.json({ users: db.data.users })
);

// Protected API routes (Auth + Audit)
const api = new Hono<AppEnv>();
api.use("/*", authMiddleware, auditMiddleware);

api.get("/me", (c) => c.json({ user: c.get("user") }));

// --- Patients ---
api.get("/patients", requirePermission("patient:read"), (c) =>
  c.json({ patients: db.data.patients })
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

  const patient = {
    id: `p-${crypto.randomUUID().slice(0, 8)}`,
    mrn: `MRN-2026-${Math.floor(1000 + Math.random() * 9000)}`,
    ...parsed.data,
    createdAt: new Date().toISOString(),
  };
  db.data.patients.unshift(patient);
  db.save();
  return c.json({ patient }, 201);
});

// --- Encounters ---
api.get("/encounters", requirePermission("encounter:read"), (c) =>
  c.json({ encounters: db.data.encounters })
);

api.post("/encounters", requirePermission("encounter:create"), async (c) => {
  const schema = z.object({
    patientId: z.string().min(1),
    department: DepartmentSchema,
    notes: z.string().default(""),
  });
  const parsed = schema.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400);

  const patientExists = db.data.patients.some((p) => p.id === parsed.data.patientId);
  if (!patientExists) return c.json({ error: "Patient not found" }, 404);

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
  db.data.encounters.unshift(encounter);
  db.save();
  return c.json({ encounter }, 201);
});

api.patch(
  "/encounters/:id/status",
  requirePermission("encounter:update"),
  async (c) => {
    const id = c.req.param("id");
    const encounter = db.data.encounters.find((e) => e.id === id);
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

    encounter.status = parsed.data.status;
    encounter.updatedAt = new Date().toISOString();
    db.save();
    return c.json({ encounter });
  }
);

// --- Orders (Lab / Imaging / Pharmacy) ---
api.get("/orders", requirePermission("order:read"), (c) =>
  c.json({ orders: db.data.orders })
);

api.patch(
  "/orders/:id/fulfill",
  requirePermission("order:lab:fulfill", (c) => {
    const order = db.data.orders.find((o) => o.id === c.req.param("id"));
    return { orderType: order?.type };
  }),
  async (c) => {
    const order = db.data.orders.find((o) => o.id === c.req.param("id"));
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

    order.status = parsed.data.status;
    order.resultOrDispenseNote = parsed.data.resultOrDispenseNote;
    order.fulfilledBy = c.get("user").id;
    order.updatedAt = new Date().toISOString();
    db.save();
    return c.json({ order });
  }
);

api.patch(
  "/orders/:id/dispense",
  requirePermission("order:rx:dispense", (c) => {
    const order = db.data.orders.find((o) => o.id === c.req.param("id"));
    return { orderType: order?.type };
  }),
  async (c) => {
    const order = db.data.orders.find((o) => o.id === c.req.param("id"));
    if (!order) return c.json({ error: "Order not found" }, 404);

    const parsed = z
      .object({ resultOrDispenseNote: z.string().min(1) })
      .safeParse(await c.req.json());
    if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400);

    if (!canTransition(ORDER_TRANSITIONS, order.status, "COMPLETED")) {
      return c.json({ error: "Invalid order state transition" }, 409);
    }

    order.status = "COMPLETED";
    order.resultOrDispenseNote = parsed.data.resultOrDispenseNote;
    order.fulfilledBy = c.get("user").id;
    order.updatedAt = new Date().toISOString();
    db.save();
    return c.json({ order });
  }
);

// --- Billing & Claims ---
api.get("/claims", requirePermission("billing:read"), (c) =>
  c.json({ claims: db.data.claims })
);

api.patch(
  "/claims/:id/status",
  requirePermission("billing:update_status"),
  async (c) => {
    const claim = db.data.claims.find((cl) => cl.id === c.req.param("id"));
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

    claim.status = parsed.data.status;
    claim.updatedAt = new Date().toISOString();
    db.save();
    return c.json({ claim });
  }
);

// --- Audit Logs ---
api.get("/audit", requirePermission("audit:read"), (c) =>
  c.json({ auditLogs: db.data.auditLogs.slice(0, 100) })
);

app.route("/api", api);

serve({ fetch: app.fetch, port: env.PORT }, (info) => {
  console.log(`HMS Hono API running at http://localhost:${info.port}`);
});
