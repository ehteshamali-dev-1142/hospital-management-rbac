import {
  ENCOUNTER_TRANSITIONS,
  ORDER_TRANSITIONS,
  isOpenStatus,
  type Encounter,
  type Order,
  type Patient,
} from "@hms/shared-types";
import type { RequestEvent, Resource } from "@/hooks/types";

function count<T>(resource: Resource<T>, predicate: (item: T) => boolean = () => true) {
  return resource.state === "ready" ? String(resource.items.filter(predicate).length) : "—";
}

export function KpiStrip({
  patients,
  encounters,
  orders,
  lastEvent,
}: {
  patients: Resource<Patient>;
  encounters: Resource<Encounter>;
  /** Null when the role cannot read orders. */
  orders: Resource<Order> | null;
  lastEvent: RequestEvent | null;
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
      <div className="flex items-baseline gap-2 md:ml-auto">
        <dt className="text-[13px] text-fg-3">Last API decision</dt>
        <dd className={`font-mono text-[13px] ${!lastEvent ? "text-fg-3" : lastEvent.ok ? "text-ok" : "text-danger"}`}>
          {!lastEvent ? "None yet" : lastEvent.status ? `HTTP ${lastEvent.status}` : "Offline"}
        </dd>
      </div>
    </dl>
  );
}

const REJECTION_TITLES: Record<number, string> = {
  0: "API unreachable",
  400: "400 · Invalid request",
  403: "403 · Blocked by access policy",
  409: "409 · Blocked by workflow state",
};

export function RejectionBanner({ event, onDismiss }: { event: RequestEvent; onDismiss: () => void }) {
  return (
    <div role="alert" className="panel flex items-start justify-between gap-3 border-l-4 border-l-danger px-4 py-3 shadow-lg">
      <div className="min-w-0">
        <p className="text-sm font-medium text-danger">
          {REJECTION_TITLES[event.status] ?? `${event.status} · Request failed`}
        </p>
        <p className="text-sm text-fg">{event.summary}</p>
        <p className="mt-1 break-all font-mono text-xs text-fg-3">{event.action}</p>
      </div>
      <button type="button" onClick={onDismiss} className="btn-secondary shrink-0">
        Dismiss
      </button>
    </div>
  );
}
