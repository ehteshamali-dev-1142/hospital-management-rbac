import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CLAIM_TRANSITIONS,
  ClaimStatusSchema,
  ENCOUNTER_TRANSITIONS,
  EncounterStatusSchema,
  ORDER_TRANSITIONS,
  OrderStatusSchema,
  canTransition,
  type Transitions,
} from "@hms/shared-types";

/** Checks every from/to pair, so an accidental extra move fails too. */
function checkMachine<S extends string>(machine: Transitions<S>, states: readonly S[], legal: string[]) {
  const actual = states.flatMap((from) => states.filter((to) => canTransition(machine, from, to)).map((to) => `${from}>${to}`));
  assert.deepEqual(actual.sort(), [...legal].sort());
}

describe("state machines", () => {
  it("encounters", () => {
    checkMachine(ENCOUNTER_TRANSITIONS, EncounterStatusSchema.options, [
      "CHECKED_IN>TRIAGED",
      "CHECKED_IN>IN_PROGRESS",
      "CHECKED_IN>CANCELLED",
      "TRIAGED>IN_PROGRESS",
      "TRIAGED>CANCELLED",
      "IN_PROGRESS>COMPLETED",
      "IN_PROGRESS>CANCELLED",
    ]);
  });

  it("orders", () => {
    checkMachine(ORDER_TRANSITIONS, OrderStatusSchema.options, [
      "PENDING>IN_PROGRESS",
      "PENDING>COMPLETED",
      "PENDING>CANCELLED",
      "IN_PROGRESS>COMPLETED",
      "IN_PROGRESS>CANCELLED",
    ]);
  });

  it("claims", () => {
    checkMachine(CLAIM_TRANSITIONS, ClaimStatusSchema.options, [
      "DRAFT>SUBMITTED",
      "SUBMITTED>PAID",
      "SUBMITTED>DENIED",
      "DENIED>DRAFT",
    ]);
  });
});
