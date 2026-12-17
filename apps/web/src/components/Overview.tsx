import type { Encounter, Order, Patient } from "@hms/shared-types";
import type { RequestEvent, Resource } from "@/hooks/useWorkbench";

function count<T>(resource: Resource<T>, predicate: (item: T) => boolean = () => true) {
  return resource.state === "ready" ? String(resource.items.filter(predicate).length) : "—";
}

const isOpen = (status: string) => status !== "COMPLETED" && status !== "CANCELLED";

export function KpiStrip({
  patients,
  encounters,
  orders,
  lastEvent,
}: {
  patients: Resource<Patient>;
  encounters: Resource<Encounter>;
  orders: Resource<Order>;
  lastEvent: RequestEvent | null;
}) {
  const decision = !lastEvent
    ? { value: "—", note: "Awaiting a request", color: "text-slate-300" }
    : lastEvent.ok
      ? { value: `HTTP ${lastEvent.status}`, note: "Permitted", color: "text-emerald-300" }
      : {
          value: lastEvent.status ? `HTTP ${lastEvent.status}` : "Offline",
          note: "Rejected",
          color: "text-rose-300",
        };

  const cards = [
    { label: "Registered Patients", value: count(patients), note: "Hospital registry", color: "text-white" },
    {
      label: "Active Encounters",
      value: count(encounters, (e) => isOpen(e.status)),
      note: "Not completed or cancelled",
      color: "text-sky-300",
    },
    {
      label: "Pending Lab & Rx Orders",
      value: count(orders, (o) => isOpen(o.status)),
      note: orders.state === "forbidden" ? "Restricted for this role" : "Pending or in progress",
      color: "text-amber-300",
    },
    { label: "Last API Decision", ...decision },
  ];

  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map((card) => (
        <div key={card.label} className="panel">
          <dt className="text-xs font-medium text-slate-400">{card.label}</dt>
          <dd className={`mt-1 text-2xl font-bold tabular-nums ${card.color}`}>{card.value}</dd>
          <dd className="text-xs text-slate-500">{card.note}</dd>
        </div>
      ))}
    </dl>
  );
}

const REJECTION_TITLES: Record<number, string> = {
  0: "API unreachable",
  400: "400 — Invalid request",
  403: "403 — Blocked by access policy",
  409: "409 — Blocked by workflow state",
};

export function RejectionBanner({
  event,
  onDismiss,
}: {
  event: RequestEvent;
  onDismiss: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex items-start justify-between gap-3 rounded-xl border border-rose-500/50 bg-rose-950/80 px-4 py-3 shadow-lg backdrop-blur"
    >
      <div className="min-w-0">
        <p className="text-sm font-semibold text-rose-200">
          {REJECTION_TITLES[event.status] ?? `${event.status} — Request failed`}
        </p>
        <p className="text-sm text-rose-100">{event.summary}</p>
        <p className="mt-1 break-all font-mono text-xs text-rose-300/80">{event.action}</p>
      </div>
      <button type="button" onClick={onDismiss} className="btn py-1 text-rose-200 hover:bg-rose-900">
        Dismiss
      </button>
    </div>
  );
}
