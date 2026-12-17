"use client";

import { useState } from "react";
import type { AuditLog } from "@hms/shared-types";
import type { Resource } from "@/hooks/types";
import { formatDateTime, formatLabel } from "@/lib/format";
import { auditActivity, auditNote } from "@/lib/messages";
import { ResourceView, SectionHeader } from "./ui";

const FILTERS = ["ALL", "ALLOW", "DENY"] as const;

const FILTER_LABELS = { ALL: "All", ALLOW: "Allowed", DENY: "Denied" } as const;

export function AuditTrail({ auditLogs, technical }: { auditLogs: Resource<AuditLog>; technical: boolean }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("ALL");
  const entries = auditLogs.items.filter(
    (log) => filter === "ALL" || log.allowed === (filter === "ALLOW")
  );

  return (
    <section className="panel overflow-hidden">
      <SectionHeader
        title="Audit trail"
        aside={
          auditLogs.state === "ready" && (
            <div className="flex gap-1 rounded-[10px] bg-raised p-1" role="group" aria-label="Filter by decision">
              {FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  aria-pressed={filter === f}
                  onClick={() => setFilter(f)}
                  className={`h-7 rounded-md px-3 text-[13px] font-medium transition-colors ${
                    filter === f ? "border border-fg/15 bg-surface text-fg" : "text-fg-2 hover:text-fg"
                  }`}
                >
                  {FILTER_LABELS[f]}
                </button>
              ))}
            </div>
          )
        }
      />
      <ResourceView
        resource={auditLogs}
        empty="No audit entries yet"
      >
        <ul className="max-h-[36rem] overflow-y-auto">
          {entries.map((log) => (
            <li key={log.id} className="row grid gap-1 py-3 sm:grid-cols-[4.5rem_1fr_auto] sm:gap-4">
              <span className={`text-[13px] font-medium leading-5 ${log.allowed ? "text-ok" : "text-danger"}`}>
                {log.allowed ? "Allowed" : "Denied"}
              </span>
              <div className="min-w-0">
                <p className="text-sm">{auditActivity(log)}</p>
                <p className="text-[13px] text-fg-2">
                  {log.actorName ?? log.actorId} · {formatLabel(log.actorRole)} · {formatLabel(log.actorDepartment)}
                </p>
                {auditNote(log) && <p className="text-[13px] text-fg-3">{auditNote(log)}</p>}
                {technical && (
                  <p className="break-all font-mono text-xs text-fg-3">
                    {[log.action, log.permission, log.statusCode && `HTTP ${log.statusCode}`].filter(Boolean).join(" · ")}
                  </p>
                )}
              </div>
              <time dateTime={log.timestamp} className="text-[13px] tabular-nums text-fg-3">
                {formatDateTime(log.timestamp)}
              </time>
            </li>
          ))}
          {entries.length === 0 && (
            <li className="row py-8 text-center text-sm text-fg-3">No {FILTER_LABELS[filter].toLowerCase()} entries</li>
          )}
        </ul>
      </ResourceView>
    </section>
  );
}
