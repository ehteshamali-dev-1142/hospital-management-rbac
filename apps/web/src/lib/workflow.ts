import type { ClaimStatus, EncounterStatus } from "@hms/shared-types";

// Mirrors apps/api/src/shared/state-machines.ts. Used only to label choices;
// the API remains the enforcement boundary and returns 409 for illegal moves.
export const ENCOUNTER_TRANSITIONS: Record<EncounterStatus, readonly EncounterStatus[]> = {
  CHECKED_IN: ["TRIAGED", "IN_PROGRESS", "CANCELLED"],
  TRIAGED: ["IN_PROGRESS", "CANCELLED"],
  IN_PROGRESS: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

export const CLAIM_TRANSITIONS: Record<ClaimStatus, readonly ClaimStatus[]> = {
  DRAFT: ["SUBMITTED"],
  SUBMITTED: ["PAID", "DENIED"],
  PAID: [],
  DENIED: ["DRAFT"],
};
