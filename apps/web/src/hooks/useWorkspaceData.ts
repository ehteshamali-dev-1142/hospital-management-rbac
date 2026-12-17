import { useCallback, useRef, useState } from "react";
import type { AuditLog, Claim, Encounter, Order, Patient, Role } from "@hms/shared-types";
import { can, canOpenTab } from "@/lib/access";
import { hmsApi, type ApiResult } from "@/lib/api-client";
import { errorMessage } from "@/lib/messages";
import type { NewEvent, Resource, WorkspaceTab } from "./types";

function loading<T>(): Resource<T> {
  return { state: "loading", items: [] };
}

function toResource<D, T>(res: ApiResult<D>, pick: (data: D) => T[]): Resource<T> {
  if (res.ok && res.data) return { state: "ready", items: pick(res.data) };
  return { state: "error", items: [] };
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
   * Loads what this role can read and the open tab needs, and nothing else, so
   * the screen never causes a denial. Claims and audit are fetched only when
   * viewed. With no role yet (personas failed to load) patients and encounters
   * are still requested, so the failure is reported.
   */
  const load = useCallback(
    async (actorId: string, role: Role | undefined, view: WorkspaceTab, announce: boolean) => {
      const sequence = ++loadSequence.current;
      setIsLoading(true);
      const allowed = canOpenTab(role, view);

      const [pat, enc, ord, clm, aud] = await Promise.all([
        hmsApi.getPatients(actorId),
        hmsApi.getEncounters(actorId),
        can(role, "order:read") ? hmsApi.getOrders(actorId) : null,
        view === "billing" && allowed ? hmsApi.getClaims(actorId) : null,
        view === "audit" && allowed ? hmsApi.getAuditLogs(actorId) : null,
      ]);
      if (sequence !== loadSequence.current) return;

      setPatients(toResource(pat, (d) => d.patients));
      setEncounters(toResource(enc, (d) => d.encounters));
      if (ord) setOrders(toResource(ord, (d) => d.orders));
      if (clm) setClaims(toResource(clm, (d) => d.claims));
      if (aud) setAuditLogs(toResource(aud, (d) => d.auditLogs));
      setIsLoading(false);

      if (!announce) return;
      const results = { patients: pat, encounters: enc, orders: ord, claims: clm, audit: aud };
      const entries = Object.entries(results).flatMap(([name, res]) => (res ? [[name, res] as const] : []));
      const failure = entries.find(([, res]) => !res.ok)?.[1];
      report(actorId, {
        action: "GET workspace data",
        status: failure ? failure.status : pat.status,
        ok: !failure,
        summary: failure
          ? errorMessage(failure.status, failure.error)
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
