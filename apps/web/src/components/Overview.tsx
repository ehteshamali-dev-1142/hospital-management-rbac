import {
  ENCOUNTER_TRANSITIONS,
  ORDER_TRANSITIONS,
  isOpenStatus,
  type Encounter,
  type Order,
  type Patient,
} from "@hms/shared-types";
import type { Resource } from "@/hooks/types";

function count<T>(resource: Resource<T>, predicate: (item: T) => boolean = () => true) {
  return resource.state === "ready" ? String(resource.items.filter(predicate).length) : "—";
}

export function KpiStrip({
  patients,
  encounters,
  orders,
}: {
  patients: Resource<Patient>;
  encounters: Resource<Encounter>;
  /** Null when the role cannot read orders. */
  orders: Resource<Order> | null;
}) {
  const figures = [
    { label: "Registered patients", value: count(patients) },
    { label: "Active encounters", value: count(encounters, (e) => isOpenStatus(ENCOUNTER_TRANSITIONS, e.status)) },
    ...(orders
      ? [{ label: "Pending lab & Rx orders", value: count(orders, (o) => isOpenStatus(ORDER_TRANSITIONS, o.status)) }]
      : []),
  ];

  return (
    <dl className="flex flex-wrap items-baseline gap-x-10 gap-y-2 px-1">
      {figures.map((f) => (
        <div key={f.label} className="flex items-baseline gap-2">
          <dd className="order-first text-2xl font-medium tabular-nums">{f.value}</dd>
          <dt className="text-[13px] text-fg-3">{f.label}</dt>
        </div>
      ))}
    </dl>
  );
}

