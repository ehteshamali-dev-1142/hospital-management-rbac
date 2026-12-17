"use client";

import { ENCOUNTER_TRANSITIONS, EncounterStatusSchema } from "@hms/shared-types";
import type { Encounter, EncounterStatus, Patient, Role } from "@hms/shared-types";
import type { Resource } from "@/hooks/types";
import { can } from "@/lib/access";
import { formatLabel } from "@/lib/format";
import { PatientLine } from "./PatientLine";
import { StageTrack } from "./StageTrack";
import { TransitionControl } from "./TransitionControl";
import { ResourceView, SectionHeader } from "./ui";

export function EncounterBoard({
  encounters,
  patients,
  role,
  busy,
  onUpdate,
}: {
  encounters: Resource<Encounter>;
  patients: Patient[];
  role?: Role;
  busy: boolean;
  onUpdate: (id: string, status: EncounterStatus) => Promise<boolean>;
}) {
  return (
    <section className="panel overflow-hidden">
      <SectionHeader title="Encounters & care flow" />
      <ResourceView resource={encounters} empty="No encounters yet">
        <ul>
          {encounters.items.map((enc) => (
              <li key={enc.id} className="row space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <PatientLine patients={patients} patientId={enc.patientId} />
                  <p className="text-[13px] text-fg-3">
                    {formatLabel(enc.department)} · <span className="font-mono">{enc.id}</span>
                  </p>
                </div>
                <p className="text-sm text-fg-2">
                  <span className="text-fg-3">Chief complaint: </span>
                  {enc.notes || "Not recorded"}
                </p>
                <StageTrack status={enc.status} />
                {can(role, "encounter:update") && (
                  <div className="sm:w-fit">
                    <TransitionControl
                      machine={ENCOUNTER_TRANSITIONS}
                      states={EncounterStatusSchema.options}
                      current={enc.status}
                      label={`Target status for encounter ${enc.id}`}
                      action="Update stage"
                      busy={busy}
                      onSubmit={(next) => onUpdate(enc.id, next)}
                    />
                  </div>
                )}
              </li>
          ))}
        </ul>
      </ResourceView>
    </section>
  );
}
