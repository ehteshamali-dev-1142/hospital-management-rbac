"use client";

import { useState } from "react";
import type { AuditLog } from "@hms/shared-types";
import type { Resource } from "@/hooks/types";
import { formatDateTime, formatLabel } from "@/lib/format";
import { ResourceView, SectionHeader } from "./ui";

const FILTERS = ["ALL", "ALLOW", "DENY"] as const;

export function AuditTrail({ auditLogs }: { auditLogs: Resource<AuditLog> }) {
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
                  {formatLabel(f)}
                </button>
              ))}
            </div>
          )
        }
      />
      <ResourceView
        resource={auditLogs}
        restricted="Only department admins and system admins can read the audit trail."
        empty="No audit entries yet"
      >
        <ul className="max-h-[36rem] overflow-y-auto">
          {entries.map((log) => (
            <li key={log.id} className="row grid gap-1 py-3 sm:grid-cols-[4rem_1fr_auto] sm:gap-4">
              <span className={`font-mono text-xs font-medium leading-5 ${log.allowed ? "text-ok" : "text-danger"}`}>
                {log.allowed ? "ALLOW" : "DENY"}
              </span>
              <div className="min-w-0">
                <p className="break-all font-mono text-[13px]">{log.action}</p>
                <p className="text-[13px] text-fg-2">
                  {log.actorName ?? log.actorId} · {formatLabel(log.actorRole)} · {formatLabel(log.actorDepartment)}
                </p>
                <p className="text-[13px] text-fg-3">
                  {[log.permission, log.reason, log.statusCode && `HTTP ${log.statusCode}`].filter(Boolean).join(" · ")}
                </p>
              </div>
              <time dateTime={log.timestamp} className="text-[13px] tabular-nums text-fg-3">
                {formatDateTime(log.timestamp)}
              </time>
            </li>
          ))}
          {entries.length === 0 && (
            <li className="row py-8 text-center text-sm text-fg-3">No {filter.toLowerCase()} entries</li>
          )}
        </ul>
      </ResourceView>
    </section>
  );
}
