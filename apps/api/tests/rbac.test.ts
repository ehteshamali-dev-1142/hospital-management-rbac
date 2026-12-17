import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { startTestApi } from "./harness.js";

const USERS = ["u-front", "u-triage", "u-doc", "u-pharm", "u-lab", "u-bill", "u-deptadmin", "u-sysadmin"] as const;
type User = (typeof USERS)[number];

// Written out by hand on purpose: deriving it from ROLE_PERMISSIONS would make
// the test agree with any mistake in that table.
const MATRIX: [method: string, url: string, allowed: readonly User[]][] = [
  ["GET", "/api/patients", USERS],
  ["POST", "/api/patients", ["u-front"]],
  ["GET", "/api/encounters", USERS],
  ["POST", "/api/encounters", ["u-front", "u-doc"]],
  ["PATCH", "/api/encounters/e-2001/status", ["u-triage", "u-doc"]],
  ["GET", "/api/orders", ["u-triage", "u-doc", "u-pharm", "u-lab", "u-bill", "u-deptadmin", "u-sysadmin"]],
  ["PATCH", "/api/orders/o-3001/fulfill", ["u-lab"]], // o-3001 is a lab order
  ["PATCH", "/api/orders/o-3002/fulfill", []], // o-3002 is a prescription
  ["PATCH", "/api/orders/o-3002/dispense", ["u-pharm"]],
  ["PATCH", "/api/orders/o-3001/dispense", []],
  ["GET", "/api/claims", ["u-bill", "u-deptadmin", "u-sysadmin"]],
  ["PATCH", "/api/claims/c-4001/status", ["u-bill"]],
  ["GET", "/api/audit", ["u-deptadmin", "u-sysadmin"]],
];

describe("RBAC", () => {
  let api: Awaited<ReturnType<typeof startTestApi>>;
  before(async () => {
    api = await startTestApi();
  });
  after(() => api.stop());

  for (const [method, url, allowed] of MATRIX) {
    it(`${method} ${url}: allows ${allowed.join(", ") || "nobody"}`, async () => {
      for (const user of USERS) {
        // An empty body cannot change anything: allowed writes stop at validation.
        const res = await api.call(method, url, user, method === "GET" ? undefined : {});
        if (allowed.includes(user)) {
          assert.equal(res.status, method === "GET" ? 200 : 400, `${user} should be allowed`);
        } else {
          assert.equal(res.status, 403, `${user} should be denied`);
          assert.equal(res.body.error.code, "FORBIDDEN");
          assert.ok(res.body.error.message);
        }
      }
    });
  }

  it("rejects a missing or unknown user with 401", async () => {
    for (const user of [undefined, "u-nobody"]) {
      const res = await api.call("GET", "/api/patients", user);
      assert.equal(res.status, 401);
      assert.equal(res.body.error.code, "UNAUTHORIZED");
    }
  });
});
