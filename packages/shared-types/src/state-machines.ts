import type { ClaimStatus, EncounterStatus, OrderStatus } from "./models";

export type Transitions<S extends string> = Record<S, readonly S[]>;

export const ENCOUNTER_TRANSITIONS: Transitions<EncounterStatus> = {
  CHECKED_IN: ["TRIAGED", "IN_PROGRESS", "CANCELLED"],
  TRIAGED: ["IN_PROGRESS", "CANCELLED"],
  IN_PROGRESS: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

export const ORDER_TRANSITIONS: Transitions<OrderStatus> = {
  PENDING: ["IN_PROGRESS", "COMPLETED", "CANCELLED"],
  IN_PROGRESS: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

export const CLAIM_TRANSITIONS: Transitions<ClaimStatus> = {
  DRAFT: ["SUBMITTED"],
  SUBMITTED: ["PAID", "DENIED"],
  PAID: [],
  DENIED: ["DRAFT"],
};

/** The normal path of a visit, in order. CANCELLED sits outside it. */
export const ENCOUNTER_STAGES: readonly EncounterStatus[] = ["CHECKED_IN", "TRIAGED", "IN_PROGRESS", "COMPLETED"];

/** Staying in the same state is not a transition, so it is never allowed. */
export function canTransition<S extends string>(machine: Transitions<S>, from: S, to: S): boolean {
  return machine[from].includes(to);
}

/** True when a record in this state can still move. */
export function isOpenStatus<S extends string>(machine: Transitions<S>, status: S): boolean {
  return machine[status].length > 0;
}
