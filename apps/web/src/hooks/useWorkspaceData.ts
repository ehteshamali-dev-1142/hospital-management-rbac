import { useCallback, useRef, useState } from "react";
import type { AuditLog, Claim, Encounter, Order, Patient } from "@hms/shared-types";
import { describeError, hmsApi, type ApiResult } from "@/lib/api-client";
import type { NewEvent, Resource, WorkspaceTab } from "./types";

function loading<T>(): Resource<T> {
  return { state: "loading", items: [] };
}

function toResource<D, T>(res: ApiResult<D>, pick: (data: D) => T[]): Resource<T> {
  if (res.ok && res.data) return { state: "ready", items: pick(res.data) };
  return { state: res.status === 403 ? "forbidden" : "error", items: [] };
}

/** The records the current persona can see. */
export function useWorkspaceData(report: (actorId: string, event: NewEvent) => void) {
  const [patients, setPatients] = useState<Resource<Patient>>(loading);
  const [encounters, setEncounters] = useState<Resource<Encounter>>(loading);
  const [orders, setOrders] = useState<Resource<Order>>(loading);
  const [claims, setClaims] = useState<Resource<Claim>>(loading);
  const [auditLogs, setAuditLogs] = useState<Resource<AuditLog>>(loading);
  const [isLoading, setIsLoading] = useState(true);

  // Only the newest load may write state, so a slow response for a previous
  // persona can never show that persona's records under the current one.
  const loadSequence = useRef(0);

  /**
   * Loads the clinical data plus whatever the open tab needs. Claims and audit
   * are fetched only when viewed, so switching persona does not fill the audit
   * trail with denials for screens nobody opened.
   */
  const load = useCallback(
    async (actorId: string, view: WorkspaceTab, announce: boolean) => {
      const sequence = ++loadSequence.current;
      setIsLoading(true);

      const [pat, enc, ord, clm, aud] = await Promise.all([
        hmsApi.getPatients(actorId),
        hmsApi.getEncounters(actorId),
        hmsApi.getOrders(actorId),
        view === "billing" ? hmsApi.getClaims(actorId) : null,
        view === "audit" ? hmsApi.getAuditLogs(actorId) : null,
      ]);
      if (sequence !== loadSequence.current) return;

      setPatients(toResource(pat, (d) => d.patients));
      setEncounters(toResource(enc, (d) => d.encounters));
      setOrders(toResource(ord, (d) => d.orders));
      if (clm) setClaims(toResource(clm, (d) => d.claims));
      if (aud) setAuditLogs(toResource(aud, (d) => d.auditLogs));
      setIsLoading(false);

      if (!announce) return;
      const results = { patients: pat, encounters: enc, orders: ord, claims: clm, audit: aud };
      const entries = Object.entries(results).flatMap(([name, res]) => (res ? [[name, res] as const] : []));
      // A 403 on a read is a normal role boundary, shown inside that panel.
      // Only real failures raise the banner.
      const failure = entries.find(([, res]) => !res.ok && res.status !== 403)?.[1];
      report(actorId, {
        action: "GET workspace data",
        status: failure ? failure.status : pat.status,
        ok: !failure,
        summary: failure
          ? describeError(failure.error, "Some workspace data could not be loaded.")
          : entries.map(([name, res]) => `${name} ${res.status}`).join(" · "),
        payload: Object.fromEntries(entries.map(([name, res]) => [name, res.status])),
      });
    },
    [report]
  );

  /** Shows loading states while the given tab's data is refetched. */
  const clear = useCallback((view: WorkspaceTab | "all") => {
    if (view === "all") {
      setPatients(loading());
      setEncounters(loading());
      setOrders(loading());
    }
    if (view === "all" || view === "billing") setClaims(loading());
    if (view === "all" || view === "audit") setAuditLogs(loading());
  }, []);

  return { patients, encounters, orders, claims, auditLogs, isLoading, load, clear };
}
