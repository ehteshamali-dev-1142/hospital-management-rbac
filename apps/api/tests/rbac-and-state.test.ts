import { describe, it, before } from "node:test";
import assert from "node:assert/strict";

const BASE_URL = process.env.API_URL ?? "http://localhost:4000";
let adminUserId = "u-admin";

async function req(method: string, path: string, userId: string, body?: unknown) {
  return fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      "x-demo-user-id": userId,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

describe("ClinicalOps HMS — Live API RBAC & State Machine Suite", () => {
  before(async () => {
    const res = await fetch(`${BASE_URL}/api/auth/personas`);
    assert.equal(res.status, 200, "Expected Hono API to be reachable on http://localhost:4000");
    const data = (await res.json()) as { users?: Array<{ id: string; role: string }> };
    const admin = (data.users ?? []).find((u) => u.role === "SYSTEM_ADMIN");
    if (admin) adminUserId = admin.id;
  });

  it("allows PHYSICIAN to read patients & orders, blocks BILLING and AUDIT", async () => {
    const p = await req("GET", "/api/patients", "u-doc");
    const o = await req("GET", "/api/orders", "u-doc");
    const b = await req("GET", "/api/claims", "u-doc");
    const a = await req("GET", "/api/audit", "u-doc");
    assert.equal(p.status, 200);
    assert.equal(o.status, 200);
    assert.equal(b.status, 403);
    assert.equal(a.status, 403);
  });

  it("blocks PHYSICIAN from dispensing RX orders (403) and handles PHARMACIST dispense state", async () => {
    const list = await req("GET", "/api/orders", "u-doc");
    const data = (await list.json()) as { orders?: Array<{ id: string; type: string; status: string }> };
    const rx = (data.orders ?? []).find((x) => x.type === "RX");
    assert.ok(rx, "Expected an RX order in seeded data");

    const denied = await req("PATCH", `/api/orders/${rx.id}/dispense`, "u-doc", { resultOrDispenseNote: "Unauthorized dispense attempt" });
    assert.equal(denied.status, 403);

    const pharmRes = await req("PATCH", `/api/orders/${rx.id}/dispense`, "u-pharm", { resultOrDispenseNote: "Verified & dispensed in test." });
    if (rx.status !== "COMPLETED") {
      assert.equal(pharmRes.status, 200);
    } else {
      assert.ok([200, 400, 409].includes(pharmRes.status), `Unexpected status for already-completed RX: ${pharmRes.status}`);
    }
  });

  it("rejects invalid encounter state transitions with 400 or 409", async () => {
    const list = await req("GET", "/api/encounters", "u-doc");
    const data = (await list.json()) as { encounters?: Array<{ id: string; status: string }> };
    const enc = (data.encounters ?? [])[0];
    assert.ok(enc, "Expected a seeded encounter");

    const invalid = await req("PATCH", `/api/encounters/${enc.id}/status`, "u-doc", { status: "COMPLETED" });
    assert.ok([400, 409].includes(invalid.status), `Expected 400 or 409, got ${invalid.status}`);
  });

  it("records ALLOW and DENY entries in the immutable audit log for SYSTEM_ADMIN", async () => {
    const res = await req("GET", "/api/audit", adminUserId);
    assert.equal(res.status, 200);
    const body = (await res.json()) as { auditLogs?: Array<{ allowed: boolean; action: string }> };
    const logs = body.auditLogs ?? [];
    assert.ok(logs.length > 0, "Expected audit log entries");
    assert.ok(logs.some((l) => l.allowed === false), "Expected at least one recorded DENY entry");
  });
});
