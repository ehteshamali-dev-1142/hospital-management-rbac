"use client";

import { useState } from "react";
import type { Transitions } from "@hms/shared-types";
import { formatLabel } from "@/lib/format";

/**
 * Picks a target state and submits it. Disallowed states stay selectable, so
 * the API's refusal can be seen, but are marked as such.
 */
export function TransitionControl<S extends string>({
  machine,
  states,
  current,
  label,
  action,
  busy,
  onSubmit,
}: {
  machine: Transitions<S>;
  states: readonly S[];
  current: S;
  /** Accessible name of the select. */
  label: string;
  action: string;
  busy: boolean;
  onSubmit: (next: S) => void;
}) {
  const [chosen, setChosen] = useState<S>();
  const allowed = machine[current];
  const choices = states.filter((s) => s !== current);
  const picked = chosen && chosen !== current ? chosen : (allowed[0] ?? choices[0]);

  return (
    <div className="flex gap-2">
      <select
        aria-label={label}
        value={picked}
        onChange={(e) => setChosen(e.target.value as S)}
        className="field min-w-0 md:min-w-48"
      >
        {choices.map((s) => (
          <option key={s} value={s}>
            {formatLabel(s)}
            {allowed.includes(s) ? "" : " (not allowed)"}
          </option>
        ))}
      </select>
      <button type="button" disabled={busy || !picked} onClick={() => picked && onSubmit(picked)} className="btn-secondary shrink-0">
        {action}
      </button>
    </div>
  );
}
