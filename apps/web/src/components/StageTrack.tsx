import { ENCOUNTER_STAGES, type EncounterStatus } from "@hms/shared-types";
import { formatLabel } from "@/lib/format";
import { Status } from "./ui";

/** Where the visit is on its way from check-in to completion. */
export function StageTrack({ status }: { status: EncounterStatus }) {
  const current = ENCOUNTER_STAGES.indexOf(status);
  if (current < 0) return <Status status={status} />;
  return (
    <ol className="grid max-w-md grid-cols-4 gap-1" aria-label="Visit stage">
      {ENCOUNTER_STAGES.map((stage, i) => (
        <li key={stage} aria-current={i === current ? "step" : undefined}>
          <span aria-hidden className={`block h-1 rounded-full ${i <= current ? "bg-accent" : "bg-fg/10"}`} />
          <span className={`mt-1 block text-xs ${i === current ? "font-medium text-fg" : "text-fg-3"}`}>
            {formatLabel(stage)}
          </span>
        </li>
      ))}
    </ol>
  );
}
