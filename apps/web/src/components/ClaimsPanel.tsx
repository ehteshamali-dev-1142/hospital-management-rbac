"use client";

import { useState } from "react";
import { ClaimStatusSchema } from "@hms/shared-types";
import type { Claim, ClaimStatus, Patient, Role } from "@hms/shared-types";
import type { Resource } from "@/hooks/useWorkbench";
import { formatLabel, formatMoney } from "@/lib/format";
import { CLAIM_TRANSITIONS } from "@/lib/workflow";
import { PatientLine } from "./PatientLine";
import { ResourceView, RoleHint, SectionHeader, StatusBadge } from "./ui";

export function ClaimsPanel({
  claims,
  patients,
  role,
  busy,
  onUpdate,
}: {
  claims: Resource<Claim>;
  patients: Patient[];
  role?: Role;
  busy: boolean;
  onUpdate: (id: string, status: ClaimStatus) => Promise<boolean>;
}) {
  const [targets, setTargets] = useState<Record<string, ClaimStatus>>({});

  return (
    <section className="panel">
      <SectionHeader title="Billing & Claims" description="Insurance claim lifecycle" />
      <ResourceView
        resource={claims}
        restricted="This role cannot view insurance claims. Switch to a Billing Specialist to manage them."
        empty="No claims yet."
      >
        <div className="mb-3">
          <RoleHint role={role} action="billing:update_status" />
        </div>
        <ul className="grid gap-3 lg:grid-cols-2">
          {claims.items.map((claim) => {
            const allowed = CLAIM_TRANSITIONS[claim.status];
            const choices = ClaimStatusSchema.options.filter((s) => s !== claim.status);
            const chosen = targets[claim.id];
            const picked = chosen && chosen !== claim.status ? chosen : (allowed[0] ?? choices[0]);

            return (
              <li key={claim.id} className="card space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-2xl font-bold tabular-nums text-white">{formatMoney(claim.amountCents)}</p>
                  <StatusBadge status={claim.status} />
                </div>
                <PatientLine patients={patients} patientId={claim.patientId} />
                <p className="text-xs text-slate-400">
                  {claim.payer} · Claim {claim.id} · Encounter {claim.encounterId}
                </p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <select
                    aria-label={`Target status for claim ${claim.id}`}
                    value={picked}
                    onChange={(e) =>
                      setTargets((prev) => ({ ...prev, [claim.id]: e.target.value as ClaimStatus }))
                    }
                    className="field"
                  >
                    {choices.map((s) => (
                      <option key={s} value={s}>
                        {formatLabel(s)}
                        {allowed.includes(s) ? "" : " (not allowed)"}
                      </option>
                    ))}
                  </select>
                  <button type="button" disabled={busy} onClick={() => onUpdate(claim.id, picked)} className="btn-primary">
                    Update Claim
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
