import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { startTestApi } from "./harness.js";

const PATIENT = { firstName: " Ada ", lastName: "Okafor", dob: "1990-02-28", phone: "555-0199" };

describe("workflows", () => {
  let api: Awaited<ReturnType<typeof startTestApi>>;
  before(async () => {
    api = await startTestApi();
  });
  after(() => api.stop());

  it("takes a new patient from registration to a completed visit", async () => {
    const created = await api.call("POST", "/api/patients", "u-front", PATIENT);
    assert.equal(created.status, 201);
    assert.equal(created.body.patient.firstName, "Ada");

    const visit = await api.call("POST", "/api/encounters", "u-front", {
      patientId: created.body.patient.id,
      department: "OUTPATIENT",
      notes: "Headache",
    });
    assert.equal(visit.status, 201);
    assert.equal(visit.body.encounter.status, "CHECKED_IN");

    const url = `/api/encounters/${visit.body.encounter.id}/status`;
    for (const status of ["TRIAGED", "IN_PROGRESS", "COMPLETED"]) {
      const res = await api.call("PATCH", url, "u-doc", { status });
      assert.equal(res.status, 200);
      assert.equal(res.body.encounter.status, status);
    }
  });

  it("answers an illegal move with 409 and the allowed next states", async () => {
    const res = await api.call("PATCH", "/api/encounters/e-2001/status", "u-doc", { status: "COMPLETED" });
    assert.equal(res.status, 409);
    assert.deepEqual(res.body.error, {
      code: "INVALID_TRANSITION",
      message: "Cannot move from TRIAGED to COMPLETED. Allowed next: IN_PROGRESS, CANCELLED.",
      from: "TRIAGED",
      to: "COMPLETED",
      allowed: ["IN_PROGRESS", "CANCELLED"],
    });
  });

  it("completes a lab order and dispenses a prescription exactly once", async () => {
    const lab = await api.call("PATCH", "/api/orders/o-3001/fulfill", "u-lab", {
      status: "COMPLETED",
      resultOrDispenseNote: "Within range",
    });
    assert.equal(lab.status, 200);
    assert.equal(lab.body.order.fulfilledBy, "u-lab");

    const note = { resultOrDispenseNote: "Dispensed" };
    assert.equal((await api.call("PATCH", "/api/orders/o-3002/dispense", "u-pharm", note)).status, 200);
    const again = await api.call("PATCH", "/api/orders/o-3002/dispense", "u-pharm", note);
    assert.equal(again.status, 409);
    assert.equal(again.body.error.code, "INVALID_TRANSITION");
  });

  it("lets only one of two simultaneous dispenses succeed", async () => {
    await api.client.execute("UPDATE orders SET status = 'PENDING' WHERE id = 'o-3002'");
    const send = () => api.call("PATCH", "/api/orders/o-3002/dispense", "u-pharm", { resultOrDispenseNote: "x" });
    const statuses = (await Promise.all([send(), send()])).map((r) => r.status).sort();
    assert.deepEqual(statuses, [200, 409]);
  });

  it("moves a claim to paid and no further", async () => {
    const set = (status: string) => api.call("PATCH", "/api/claims/c-4001/status", "u-bill", { status });
    assert.equal((await set("DRAFT")).status, 409, "staying put is not a transition");
    assert.equal((await set("SUBMITTED")).status, 200);
    assert.equal((await set("PAID")).status, 200);
    assert.equal((await set("DENIED")).status, 409);
  });
});
