"use client";

import { useState } from "react";
import { ORDER_TRANSITIONS, isOpenStatus } from "@hms/shared-types";
import type { Order, OrderType, Patient, Role } from "@hms/shared-types";
import type { Resource } from "@/hooks/types";
import { PatientLine } from "./PatientLine";
import { ResourceView, RoleHint, SectionHeader, Status } from "./ui";

const ACTION_LABELS: Record<OrderType, string> = {
  RX: "Dispense Rx",
  LAB: "Complete lab",
  IMAGING: "Complete imaging",
};

const TYPE_LABELS: Record<OrderType, string> = { RX: "Pharmacy", LAB: "Lab", IMAGING: "Imaging" };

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
    <section className="panel overflow-hidden">
      <SectionHeader
        title="Orders · Lab & pharmacy"
        aside={
          <RoleHint role={role} actions={["order:rx:dispense", "order:lab:fulfill"]}>
            View only for your role
          </RoleHint>
        }
      />
      <ResourceView resource={orders} restricted="This role cannot view lab or pharmacy orders." empty="No orders yet">
        <ul>
          {orders.items.map((order) => {
            const open = isOpenStatus(ORDER_TRANSITIONS, order.status);
            return (
              <li key={order.id} className="row space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-[15px] font-medium">{order.details}</p>
                    <p className="text-[13px] text-fg-3">{TYPE_LABELS[order.type]} order</p>
                  </div>
                  <Status status={order.status} />
                </div>
                <PatientLine patients={patients} patientId={order.patientId} />
                {order.resultOrDispenseNote && (
                  <p className="text-sm text-fg-2">
                    <span className="text-fg-3">Fulfillment note: </span>
                    {order.resultOrDispenseNote}
                  </p>
                )}
                {open && (
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      value={notes[order.id] ?? ""}
                      onChange={(e) => setNotes((prev) => ({ ...prev, [order.id]: e.target.value }))}
                      placeholder={order.type === "RX" ? "Dispense note, required" : "Result note, required"}
                      aria-label={`Note for order ${order.id}`}
                      className="field"
                    />
                    <button type="button" disabled={busy} onClick={() => complete(order)} className="btn-secondary shrink-0 sm:w-40">
                      {ACTION_LABELS[order.type]}
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </ResourceView>
    </section>
  );
}
