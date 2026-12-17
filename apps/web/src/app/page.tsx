"use client";

import { useState } from "react";
import { ApiTrace } from "@/components/ApiTrace";
import { AuditTrail } from "@/components/AuditTrail";
import { ClaimsPanel } from "@/components/ClaimsPanel";
import { CommandBar } from "@/components/CommandBar";
import { EncounterBoard } from "@/components/EncounterBoard";
import { OrderBoard } from "@/components/OrderBoard";
import { Notice } from "@/components/Notice";
import { KpiStrip } from "@/components/Overview";
import { PatientRegistry } from "@/components/PatientRegistry";
import { useWorkbench } from "@/hooks/useWorkbench";
import { can } from "@/lib/access";

export default function HospitalWorkbenchPage() {
  const wb = useWorkbench();
  const [traceOpen, setTraceOpen] = useState(false);
  const role = wb.activeUser?.role;
  const showOrders = can(role, "order:read");

  return (
    <div className="min-h-screen">
      <CommandBar
        personas={wb.personas}
        userId={wb.userId}
        activeUser={wb.activeUser}
        tab={wb.tab}
        busy={wb.isSubmitting}
        isLoading={wb.isLoading}
        onPersonaChange={wb.switchPersona}
        onTabChange={wb.openTab}
        onRefresh={wb.refresh}
      />

      <main className="mx-auto max-w-7xl space-y-4 px-4 py-4 sm:px-6 sm:py-6">
        <KpiStrip
          patients={wb.patients}
          encounters={wb.encounters}
          orders={showOrders ? wb.orders : null}
        />

        {/* Keyed by persona so drafts and selections never carry over between staff. */}
        <div key={wb.userId}>
          {wb.tab === "clinical" && (
            <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
              <div className="min-w-0 lg:col-span-4">
                <PatientRegistry
                  patients={wb.patients}
                  role={role}
                  busy={wb.isSubmitting}
                  onRegister={wb.registerPatient}
                  onInvalid={wb.reportInvalid}
                />
              </div>
              <div className="min-w-0 space-y-4 lg:col-span-8">
                <EncounterBoard
                  encounters={wb.encounters}
                  patients={wb.patients.items}
                  role={role}
                  busy={wb.isSubmitting}
                  onUpdate={wb.updateEncounter}
                />
                {showOrders && (
                  <OrderBoard
                    orders={wb.orders}
                    patients={wb.patients.items}
                    role={role}
                    busy={wb.isSubmitting}
                    onComplete={wb.completeOrder}
                  />
                )}
              </div>
            </div>
          )}
          {wb.tab === "billing" && (
            <ClaimsPanel
              claims={wb.claims}
              patients={wb.patients.items}
              role={role}
              busy={wb.isSubmitting}
              onUpdate={wb.updateClaim}
            />
          )}
          {wb.tab === "audit" && <AuditTrail auditLogs={wb.auditLogs} technical={traceOpen} />}
        </div>

        {/* Stays visible wherever the user has scrolled to. */}
        <div aria-live="polite" className="sticky bottom-3 z-30">
          {wb.notice && <Notice event={wb.notice} onDismiss={wb.dismissNotice} />}
        </div>

        <ApiTrace event={wb.lastEvent} open={traceOpen} onToggle={() => setTraceOpen((open) => !open)} />
      </main>
    </div>
  );
}
