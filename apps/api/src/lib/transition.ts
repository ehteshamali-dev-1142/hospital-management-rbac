import { canTransition, type Transitions } from "@hms/shared-types";
import { HttpError } from "./errors.js";

/** Throws a 409 that says which moves are possible from the current state. */
export function assertTransition<S extends string>(machine: Transitions<S>, from: S, to: S): void {
  if (canTransition(machine, from, to)) return;

  const allowed = machine[from];
  const next = allowed.length ? `Allowed next: ${allowed.join(", ")}` : `${from} is final`;
  throw new HttpError("INVALID_TRANSITION", `Cannot move from ${from} to ${to}. ${next}.`, { from, to, allowed });
}
