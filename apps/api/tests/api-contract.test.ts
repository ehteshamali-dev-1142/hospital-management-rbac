import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { startTestApi } from "./harness.js";

const VALID = { firstName: "A", lastName: "B", dob: "1990-01-01", phone: "555-0100" };

describe("errors and audit log", () => {
  let api: Awaited<ReturnType<typeof startTestApi>>;
  before(async () => {
    api = await startTestApi();
  });
  after(() => api.stop());

  const newest = async () => (await api.call("GET", "/api/audit", "u-sysadmin")).body.auditLogs as Record<string, unknown>[];

  it("returns 400 for malformed JSON", async () => {
    const res = await api.call("POST", "/api/patients", "u-front", "{oops");
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, "VALIDATION_FAILED");
  });

  it("returns 400 with field details for invalid input", async () => {
    for (const [field, value] of [["firstName", "  "], ["dob", "banana"], ["dob", "2026-02-30"], ["dob", "2999-01-01"]]) {
      const res = await api.call("POST", "/api/patients", "u-front", { ...VALID, [field as string]: value });
      assert.equal(res.status, 400, `${field}=${value}`);
      assert.ok(res.body.error.details[field as string]);
    }
  });

  it("returns 404 for missing records and routes", async () => {
    const cases = [
      ["PATCH", "/api/encounters/e-none/status", "u-doc", { status: "TRIAGED" }],
      ["PATCH", "/api/claims/c-none/status", "u-bill", { status: "PAID" }],
      ["PATCH", "/api/orders/o-none/dispense", "u-pharm", { resultOrDispenseNote: "x" }],
      ["GET", "/api/nothing", "u-doc", undefined],
    ] as const;
    for (const [method, url, user, body] of cases) {
      const res = await api.call(method, url, user, body);
      assert.equal(res.status, 404, url);
      assert.equal(res.body.error.code, "NOT_FOUND");
    }
  });

  it("returns 413 for an oversized body", async () => {
    const res = await api.call("POST", "/api/patients", "u-front", { ...VALID, firstName: "x".repeat(40_000) });
    assert.equal(res.status, 413);
  });

  it("only allows the configured browser origin", async () => {
    const from = (origin: string) => api.app.request("/health", { headers: { Origin: origin } });
    assert.equal((await from("http://localhost:3000")).headers.get("access-control-allow-origin"), "http://localhost:3000");
    assert.equal((await from("https://evil.example")).headers.get("access-control-allow-origin"), null);
  });

  it("records a denial with the permission that was refused", async () => {
    await api.call("GET", "/api/claims", "u-doc");
    const [entry] = await newest().then((logs) => logs.filter((l) => l.actorId === "u-doc"));
    assert.equal(entry?.allowed, false);
    assert.equal(entry?.statusCode, 403);
    assert.equal(entry?.permission, "billing:read");
    assert.equal(entry?.actorName, "Dr. Arjun Patel");
    assert.equal(entry?.actorDepartment, "OUTPATIENT");
  });

  it("records an allowed request that failed as allowed, not denied", async () => {
    await api.call("PATCH", "/api/encounters/e-2001/status", "u-triage", { status: "COMPLETED" });
    const entry = (await newest()).find((l) => l.actorId === "u-triage");
    assert.equal(entry?.allowed, true);
    assert.equal(entry?.statusCode, 409);
    assert.equal(entry?.resourceId, "e-2001");
  });

  it("writes exactly one entry per permission check, and none without one", async () => {
    const count = async () => Number((await api.client.execute("SELECT COUNT(*) AS n FROM audit_logs")).rows[0]?.n);
    const start = await count();
    await api.call("GET", "/api/me", "u-doc");
    await api.call("GET", "/api/patients", "u-nobody");
    assert.equal(await count(), start);
    await api.call("GET", "/api/patients", "u-doc");
    assert.equal(await count(), start + 1);
  });

  it("upgrades an audit table created by the previous schema", async () => {
    for (const column of ["actor_name", "permission", "status_code"]) {
      await api.client.execute(`ALTER TABLE audit_logs DROP COLUMN ${column}`);
    }
    await api.migrate();
    await api.call("GET", "/api/patients", "u-doc");
    assert.equal((await newest()).find((l) => l.actorId === "u-doc")?.statusCode, 200);
  });
});
