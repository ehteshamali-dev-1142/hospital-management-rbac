"use client";

import { CLAIM_TRANSITIONS, ClaimStatusSchema } from "@hms/shared-types";
import type { Claim, ClaimStatus, Patient, Role } from "@hms/shared-types";
import type { Resource } from "@/hooks/types";
import { formatMoney } from "@/lib/format";
import { PatientLine } from "./PatientLine";
import { TransitionControl } from "./TransitionControl";
import { ResourceView, RoleHint, SectionHeader, Status } from "./ui";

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
  return (
    <section className="panel overflow-hidden">
      <SectionHeader
        title="Billing & claims"
        aside={
          claims.state === "ready" && (
            <RoleHint role={role} actions={["billing:update_status"]}>
              View only for your role
            </RoleHint>
          )
        }
      />
      <ResourceView
        resource={claims}
        restricted="This role cannot view insurance claims. Switch to a billing specialist to manage them."
        empty="No claims yet"
      >
        <ul>
          {claims.items.map((claim) => (
              <li key={claim.id} className="row grid gap-3 md:grid-cols-[10rem_1fr_auto] md:items-center">
                <div>
                  <p className="text-2xl font-medium tabular-nums">{formatMoney(claim.amountCents)}</p>
                  <Status status={claim.status} />
                </div>
                <div className="space-y-1">
                  <PatientLine patients={patients} patientId={claim.patientId} />
                  <p className="text-[13px] text-fg-3">
                    {claim.payer} · Claim {claim.id} · Encounter {claim.encounterId}
                  </p>
                </div>
                <TransitionControl
                  machine={CLAIM_TRANSITIONS}
                  states={ClaimStatusSchema.options}
                  current={claim.status}
                  label={`Target status for claim ${claim.id}`}
                  action="Update claim"
                  busy={busy}
                  onSubmit={(next) => onUpdate(claim.id, next)}
                />
              </li>
          ))}
        </ul>
      </ResourceView>
    </section>
  );
}
