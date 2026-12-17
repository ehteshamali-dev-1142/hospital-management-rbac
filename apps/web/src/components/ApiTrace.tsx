import type { RequestEvent } from "@/hooks/types";

/**
 * For technical reviewers: the latest request and its raw response. Closed by
 * default; opening it also adds technical detail to the audit trail.
 */
export function ApiTrace({
  event,
  open,
  onToggle,
}: {
  event: RequestEvent | null;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <footer className="space-y-3 pt-6">
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="text-xs text-fg-3 underline-offset-4 hover:text-fg hover:underline"
      >
        Developer / API trace
      </button>
      {open && (
        <div className="panel space-y-2 px-4 py-3 text-xs sm:px-5">
          {event ? (
            <>
              <p className="break-all font-mono text-fg">
                {event.status || "No response"} · {event.action}
              </p>
              <p className="text-fg-3">
                {event.actor} · {event.time}
              </p>
              <pre className="max-h-72 overflow-auto rounded-lg border border-fg/10 bg-raised p-3 font-mono text-fg-2">
                {JSON.stringify(event.payload, null, 2)}
              </pre>
            </>
          ) : (
            <p className="text-fg-3">No requests yet.</p>
          )}
        </div>
      )}
    </footer>
  );
}
