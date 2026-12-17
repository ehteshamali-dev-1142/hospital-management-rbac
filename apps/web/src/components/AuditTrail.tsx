"use client";

import { useState } from "react";
import type { AuditLog } from "@hms/shared-types";
import type { Resource } from "@/hooks/useWorkbench";
import { formatDateTime, formatLabel } from "@/lib/format";
import { ResourceView, SectionHeader } from "./ui";

const FILTERS = ["ALL", "ALLOW", "DENY"] as const;

export function AuditTrail({ auditLogs }: { auditLogs: Resource<AuditLog> }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("ALL");
  const entries = auditLogs.items.filter(
    (log) => filter === "ALL" || log.allowed === (filter === "ALLOW")
  );

  return (
    <section className="panel">
      <SectionHeader
        title="Audit Trail"
        description="Latest 100 access decisions, newest first"
        aside={
          auditLogs.state === "ready" && (
            <div className="flex gap-1" role="group" aria-label="Filter by decision">
              {FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  aria-pressed={filter === f}
                  onClick={() => setFilter(f)}
                  className={`btn py-1 text-xs ${
                    filter === f ? "bg-sky-600 text-white" : "bg-slate-800 text-slate-300 hover:text-white"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          )
        }
      />
      <ResourceView
        resource={auditLogs}
        restricted="Only Department Admins and System Admins can read the audit trail."
        empty="No audit entries yet."
      >
        <ul className="max-h-[34rem] space-y-2 overflow-y-auto pr-1">
          {entries.map((log) => (
            <li key={log.id} className="card flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`badge font-mono ${
                      log.allowed
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                        : "border-rose-500/40 bg-rose-500/10 text-rose-300"
                    }`}
                  >
                    {log.allowed ? "ALLOW" : "DENY"}
                  </span>
                  <span className="break-all font-mono text-xs text-slate-200">{log.action}</span>
                  <span className="text-xs text-slate-400">by {formatLabel(log.actorRole)}</span>
                </div>
                {log.reason && <p className="text-xs text-slate-400">{log.reason}</p>}
              </div>
              <time dateTime={log.timestamp} className="shrink-0 text-xs text-slate-500">
                {formatDateTime(log.timestamp)}
              </time>
            </li>
          ))}
          {entries.length === 0 && (
            <li className="py-6 text-center text-sm text-slate-400">No {filter} entries.</li>
          )}
        </ul>
      </ResourceView>
    </section>
  );
}
