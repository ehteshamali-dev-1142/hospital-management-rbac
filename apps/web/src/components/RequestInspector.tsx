import type { RequestEvent } from "@/hooks/types";

export function RequestInspector({ event }: { event: RequestEvent | null }) {
  return (
    <details className="panel px-4 py-3 sm:px-5">
      <summary className="cursor-pointer text-sm font-medium">
        Request &amp; policy inspector
      </summary>
      {event ? (
        <div className="mt-3 space-y-2 border-t border-fg/10 pt-3">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs">
            <dt className="text-fg-3">Status</dt>
            <dd className={`font-mono font-medium ${event.ok ? "text-ok" : "text-danger"}`}>
              {event.status || "No response"}
            </dd>
            <dt className="text-fg-3">Action</dt>
            <dd className="break-all font-mono text-fg">{event.action}</dd>
            <dt className="text-fg-3">Actor</dt>
            <dd className="text-fg">{event.actor}</dd>
            <dt className="text-fg-3">Summary</dt>
            <dd className="text-fg">{event.summary}</dd>
            <dt className="text-fg-3">Time</dt>
            <dd className="text-fg">{event.time}</dd>
          </dl>
          <pre className="max-h-72 overflow-auto rounded-lg border border-fg/10 bg-raised p-3 font-mono text-xs text-fg-2">
            {JSON.stringify(event.payload, null, 2)}
          </pre>
        </div>
      ) : (
        <p className="mt-3 text-xs text-fg-3">No requests yet.</p>
      )}
    </details>
  );
}
