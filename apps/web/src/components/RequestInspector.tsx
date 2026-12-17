import type { RequestEvent } from "@/hooks/useWorkbench";

export function RequestInspector({ event }: { event: RequestEvent | null }) {
  return (
    <details className="panel">
      <summary className="cursor-pointer text-sm font-semibold text-white">
        Request &amp; Policy Inspector
      </summary>
      {event ? (
        <div className="mt-3 space-y-2 border-t border-slate-800 pt-3">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs">
            <dt className="text-slate-500">Status</dt>
            <dd className={`font-mono font-semibold ${event.ok ? "text-emerald-300" : "text-rose-300"}`}>
              {event.status || "No response"}
            </dd>
            <dt className="text-slate-500">Action</dt>
            <dd className="break-all font-mono text-slate-200">{event.action}</dd>
            <dt className="text-slate-500">Actor</dt>
            <dd className="text-slate-200">{event.actor}</dd>
            <dt className="text-slate-500">Summary</dt>
            <dd className="text-slate-200">{event.summary}</dd>
            <dt className="text-slate-500">Time</dt>
            <dd className="text-slate-200">{event.time}</dd>
          </dl>
          <pre className="max-h-72 overflow-auto rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-xs text-slate-300">
            {JSON.stringify(event.payload, null, 2)}
          </pre>
        </div>
      ) : (
        <p className="mt-3 text-xs text-slate-400">No requests yet.</p>
      )}
    </details>
  );
}
