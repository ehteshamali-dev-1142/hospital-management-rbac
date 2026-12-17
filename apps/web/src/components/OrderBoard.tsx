"use client";

import { useState } from "react";
import type { Order, Patient, Role } from "@hms/shared-types";
import type { Resource } from "@/hooks/useWorkbench";
import { PatientLine } from "./PatientLine";
import { ResourceView, RoleHint, SectionHeader, StatusBadge } from "./ui";

const ACTION_LABELS: Record<Order["type"], string> = {
  RX: "Dispense Rx",
  LAB: "Complete Lab",
  IMAGING: "Complete Imaging",
};

export function OrderBoard({
  orders,
  patients,
  role,
  busy,
  onComplete,
}: {
  orders: Resource<Order>;
  patients: Patient[];
  role?: Role;
  busy: boolean;
  onComplete: (order: Order, note: string) => Promise<boolean>;
}) {
  const [notes, setNotes] = useState<Record<string, string>>({});

  const complete = async (order: Order) => {
    if (await onComplete(order, notes[order.id] ?? "")) {
      setNotes((prev) => ({ ...prev, [order.id]: "" }));
    }
  };

  return (
    <section className="panel">
      <SectionHeader
        title="Orders — Lab & Pharmacy"
        description="Pharmacists dispense Rx; lab technicians complete lab and imaging"
      />
      <ResourceView
        resource={orders}
        restricted="This role cannot view lab or pharmacy orders."
        empty="No orders yet."
      >
        <ul className="space-y-3">
          {orders.items.map((order) => {
            const open = order.status !== "COMPLETED" && order.status !== "CANCELLED";
            return (
              <li key={order.id} className="card space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="badge border-indigo-500/40 bg-indigo-500/10 font-mono text-indigo-200">
                    {order.type}
                  </span>
                  <span className="font-semibold text-white">{order.details}</span>
                  <StatusBadge status={order.status} />
                </div>
                <PatientLine patients={patients} patientId={order.patientId} showAllergies={order.type === "RX"} />
                <p className="text-sm text-slate-300">
                  <span className="text-slate-500">Fulfillment note: </span>
                  {order.resultOrDispenseNote || "None yet"}
                </p>
                {open && (
                  <>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <input
                        value={notes[order.id] ?? ""}
                        onChange={(e) => setNotes((prev) => ({ ...prev, [order.id]: e.target.value }))}
                        placeholder={order.type === "RX" ? "Dispense note (required)" : "Result note (required)"}
                        aria-label={`Note for order ${order.id}`}
                        className="field"
                      />
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => complete(order)}
                        className={order.type === "RX" ? "btn-success" : "btn-primary"}
                      >
                        {ACTION_LABELS[order.type]}
                      </button>
                    </div>
                    <RoleHint role={role} action={order.type === "RX" ? "order:rx:dispense" : "order:lab:fulfill"} />
                  </>
                )}
              </li>
            );
          })}
        </ul>
      </ResourceView>
    </section>
  );
}
