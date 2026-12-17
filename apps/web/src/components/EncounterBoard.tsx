"use client";

import { useState } from "react";
import { EncounterStatusSchema } from "@hms/shared-types";
import type { Encounter, EncounterStatus, Patient, Role } from "@hms/shared-types";
import type { Resource } from "@/hooks/useWorkbench";
import { formatLabel } from "@/lib/format";
import { ENCOUNTER_TRANSITIONS } from "@/lib/workflow";
import { PatientLine } from "./PatientLine";
import { ResourceView, RoleHint, SectionHeader, StatusBadge } from "./ui";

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
  const [targets, setTargets] = useState<Record<string, EncounterStatus>>({});

  return (
    <section className="panel">
      <SectionHeader title="Encounters & Care Flow" description="Visit stages are guarded by the server state machine" />
      <div className="mb-3">
        <RoleHint role={role} action="encounter:update" />
      </div>
      <ResourceView
        resource={encounters}
        restricted="This role cannot view encounters."
        empty="No encounters yet."
      >
        <ul className="space-y-3">
          {encounters.items.map((enc) => {
            const allowed = ENCOUNTER_TRANSITIONS[enc.status];
            const choices = EncounterStatusSchema.options.filter((s) => s !== enc.status);
            const chosen = targets[enc.id] ?? allowed[0] ?? choices[0];
            const picked = chosen === enc.status ? (allowed[0] ?? choices[0]) : chosen;

            return (
              <li key={enc.id} className="card flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="badge border-slate-700 bg-slate-800 text-slate-200">
                      {formatLabel(enc.department)}
                    </span>
                    <StatusBadge status={enc.status} />
                    <span className="font-mono text-xs text-slate-500">{enc.id}</span>
                  </div>
                  <PatientLine patients={patients} patientId={enc.patientId} />
                  <p className="text-sm text-slate-300">
                    <span className="text-slate-500">Chief complaint: </span>
                    {enc.notes || "Not recorded"}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <select
                    aria-label={`Target status for encounter ${enc.id}`}
                    value={picked}
                    onChange={(e) =>
                      setTargets((prev) => ({ ...prev, [enc.id]: e.target.value as EncounterStatus }))
                    }
                    className="field sm:w-48"
                  >
                    {choices.map((s) => (
                      <option key={s} value={s}>
                        {formatLabel(s)}
                        {allowed.includes(s) ? "" : " (not allowed)"}
                      </option>
                    ))}
                  </select>
                  <button type="button" disabled={busy} onClick={() => onUpdate(enc.id, picked)} className="btn-primary">
                    Update Stage
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </ResourceView>
    </section>
  );
}
