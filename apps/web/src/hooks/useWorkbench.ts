"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  AuditLog,
  AuthUser,
  Claim,
  Encounter,
  Order,
  Patient,
} from "@hms/shared-types";
import { describeError, hmsApi, type ApiResult, type NewPatient } from "@/lib/api-client";
import { formatLabel } from "@/lib/format";

export type WorkspaceTab = "clinical" | "billing" | "audit";

export interface Resource<T> {
  state: "loading" | "ready" | "forbidden" | "error";
  items: T[];
}

export interface RequestEvent {
  time: string;
  actor: string;
  action: string;
  status: number;
  ok: boolean;
  summary: string;
  payload: unknown;
}

const DEFAULT_PERSONA = "u-doc";

function loading<T>(): Resource<T> {
  return { state: "loading", items: [] };
}

function toResource<D, T>(res: ApiResult<D>, pick: (data: D) => T[]): Resource<T> {
  if (res.ok && res.data) return { state: "ready", items: pick(res.data) ?? [] };
  return { state: res.status === 403 ? "forbidden" : "error", items: [] };
}

export function useWorkbench() {
  const [personas, setPersonas] = useState<AuthUser[]>([]);
  const [userId, setUserId] = useState(DEFAULT_PERSONA);
  const [tab, setTab] = useState<WorkspaceTab>("clinical");

  const [patients, setPatients] = useState<Resource<Patient>>(loading);
  const [encounters, setEncounters] = useState<Resource<Encounter>>(loading);
  const [orders, setOrders] = useState<Resource<Order>>(loading);
  const [claims, setClaims] = useState<Resource<Claim>>(loading);
  const [auditLogs, setAuditLogs] = useState<Resource<AuditLog>>(loading);

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastEvent, setLastEvent] = useState<RequestEvent | null>(null);
  const [rejection, setRejection] = useState<RequestEvent | null>(null);

  // Only the newest load may write state, so a slow response for a previous
  // persona can never show that persona's records under the current one.
  const loadSequence = useRef(0);
  const personasRef = useRef<AuthUser[]>([]);

  const record = useCallback(
    (actorId: string, event: Omit<RequestEvent, "time" | "actor">) => {
      const user = personasRef.current.find((p) => p.id === actorId);
      const full: RequestEvent = {
        ...event,
        time: new Date().toLocaleTimeString(),
        actor: user ? `${user.name} (${user.role})` : actorId,
      };
      setLastEvent(full);
      setRejection(full.ok ? null : full);
    },
    []
  );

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
      const entries = Object.entries(results).flatMap(([name, res]) =>
        res ? [[name, res] as const] : []
      );
      // A 403 on a read is a normal role boundary, shown inside that panel.
      // Only real failures raise the banner.
      const failure = entries.find(([, res]) => !res.ok && res.status !== 403)?.[1];
      record(actorId, {
        action: "GET workspace data",
        status: failure ? failure.status : pat.status,
        ok: !failure,
        summary: failure
          ? describeError(failure.error, "Some workspace data could not be loaded.")
          : entries.map(([name, res]) => `${name} ${res.status}`).join(" · "),
        payload: Object.fromEntries(entries.map(([name, res]) => [name, res.status])),
      });
    },
    [record]
  );

  const connect = useCallback(
    async (actorId: string, view: WorkspaceTab) => {
      if (personasRef.current.length === 0) {
        const res = await hmsApi.getPersonas();
        const list = res.data?.users ?? [];
        personasRef.current = list;
        setPersonas(list);
        if (list.length && !list.some((p) => p.id === actorId)) {
          actorId = list[0].id;
          setUserId(actorId);
        }
      }
      await load(actorId, view, true);
    },
    [load]
  );

  useEffect(() => {
    void connect(DEFAULT_PERSONA, "clinical");
  }, [connect]);

  const switchPersona = (nextId: string) => {
    setUserId(nextId);
    setPatients(loading());
    setEncounters(loading());
    setOrders(loading());
    setClaims(loading());
    setAuditLogs(loading());
    setRejection(null);
    void load(nextId, tab, true);
  };

  const openTab = (next: WorkspaceTab) => {
    setTab(next);
    setRejection(null);
    if (next === "billing") setClaims(loading());
    if (next === "audit") setAuditLogs(loading());
    if (next !== "clinical") void load(userId, next, true);
  };

  const refresh = () => void connect(userId, tab);

  /** Runs a write request, records the decision, then refreshes without overwriting it. */
  async function mutate<D>(
    action: string,
    send: () => Promise<ApiResult<D>>,
    describe: (data: D) => { summary: string; payload: unknown }
  ): Promise<boolean> {
    setIsSubmitting(true);
    try {
      const res = await send();
      if (res.ok && res.data) {
        record(userId, { action, status: res.status, ok: true, ...describe(res.data) });
        await load(userId, tab, false);
        return true;
      }
      record(userId, {
        action,
        status: res.status,
        ok: false,
        summary: describeError(res.error, "The request was rejected."),
        payload: res.error ?? {},
      });
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }

  /** Records a problem caught in the browser, before any request is sent. */
  const reportInvalid = (action: string, summary: string) =>
    record(userId, {
      action,
      status: 400,
      ok: false,
      summary,
      payload: { validation: summary, sent: false },
    });

  const registerPatient = (patient: NewPatient) =>
    mutate("POST /api/patients", () => hmsApi.createPatient(userId, patient), ({ patient: p }) => ({
      summary: `Registered ${p.firstName} ${p.lastName} (${p.mrn})`,
      payload: p,
    }));

  const updateEncounter = (id: string, status: Encounter["status"]) =>
    mutate(
      `PATCH /api/encounters/${id}/status`,
      () => hmsApi.updateEncounterStatus(userId, id, status),
      ({ encounter }) => ({
        summary: `Encounter ${id} is now ${formatLabel(encounter.status)}`,
        payload: encounter,
      })
    );

  const completeOrder = (order: Order, note: string) => {
    const endpoint = order.type === "RX" ? "dispense" : "fulfill";
    const action = `PATCH /api/orders/${order.id}/${endpoint}`;
    if (!note.trim()) {
      reportInvalid(action, `Enter a note for "${order.details}" before completing it.`);
      return Promise.resolve(false);
    }
    return mutate(
      action,
      () =>
        order.type === "RX"
          ? hmsApi.dispenseOrder(userId, order.id, note.trim())
          : hmsApi.fulfillOrder(userId, order.id, note.trim()),
      (data) => ({
        summary: `${order.type === "RX" ? "Dispensed" : "Completed"}: ${order.details}`,
        payload: data.order,
      })
    );
  };

  const updateClaim = (id: string, status: Claim["status"]) =>
    mutate(
      `PATCH /api/claims/${id}/status`,
      () => hmsApi.updateClaimStatus(userId, id, status),
      ({ claim }) => ({
        summary: `Claim ${id} is now ${formatLabel(claim.status)}`,
        payload: claim,
      })
    );

  return {
    personas,
    userId,
    activeUser: personas.find((p) => p.id === userId) ?? null,
    tab,
    patients,
    encounters,
    orders,
    claims,
    auditLogs,
    isLoading,
    isSubmitting,
    lastEvent,
    rejection,
    dismissRejection: () => setRejection(null),
    switchPersona,
    openTab,
    refresh,
    reportInvalid,
    registerPatient,
    updateEncounter,
    completeOrder,
    updateClaim,
  };
}
