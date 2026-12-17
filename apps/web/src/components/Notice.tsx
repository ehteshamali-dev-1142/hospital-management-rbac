"use client";

import { useEffect } from "react";
import type { RequestEvent } from "@/hooks/types";

const SUCCESS_MS = 5000;

const ERROR_TITLES: Record<number, string> = {
  0: "Connection problem",
  400: "Check the details",
  403: "Not permitted",
  409: "Action not possible",
};

/** Success messages clear themselves; problems stay until dismissed. */
export function Notice({ event, onDismiss }: { event: RequestEvent; onDismiss: () => void }) {
  useEffect(() => {
    if (!event.ok) return;
    const timer = setTimeout(onDismiss, SUCCESS_MS);
    return () => clearTimeout(timer);
  }, [event, onDismiss]);

  return (
    <div
      role={event.ok ? undefined : "alert"}
      className={`panel flex items-center justify-between gap-3 border-l-4 px-4 py-3 shadow-lg ${
        event.ok ? "border-l-ok" : "border-l-danger"
      }`}
    >
      <div className="min-w-0">
        {!event.ok && (
          <p className="text-sm font-medium text-danger">{ERROR_TITLES[event.status] ?? "Something went wrong"}</p>
        )}
        <p className="text-sm text-fg">{event.summary}</p>
      </div>
      <button type="button" onClick={onDismiss} className="btn-secondary shrink-0">
        Dismiss
      </button>
    </div>
  );
}
