"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { AuthUser } from "@hms/shared-types";
import { canOpenTab } from "@/lib/access";
import { hmsApi } from "@/lib/api-client";
import type { NewEvent, WorkspaceTab } from "./types";
import { useRecordActions } from "./useRecordActions";
import { useRequestLog } from "./useRequestLog";
import { useWorkspaceData } from "./useWorkspaceData";

const DEFAULT_PERSONA = "u-doc";

/** Screen state and actions for the workbench. */
export function useWorkbench() {
  const [personas, setPersonas] = useState<AuthUser[]>([]);
  const [userId, setUserId] = useState(DEFAULT_PERSONA);
  const [tab, setTab] = useState<WorkspaceTab>("clinical");
  const personasRef = useRef<AuthUser[]>([]);

  const { lastEvent, rejection, record: log, dismissRejection, reset } = useRequestLog();

  const record = useCallback(
    (actorId: string, event: NewEvent) => {
      const user = personasRef.current.find((p) => p.id === actorId);
      log(user ? `${user.name} (${user.role})` : actorId, event);
    },
    [log]
  );

  const data = useWorkspaceData(record);
  const { load, clear } = data;
  const roleOf = useCallback((id: string) => personasRef.current.find((p) => p.id === id)?.role, []);

  const connect = useCallback(
    async (actorId: string, view: WorkspaceTab) => {
      if (personasRef.current.length === 0) {
        const res = await hmsApi.getPersonas();
        const list = res.data?.users ?? [];
        personasRef.current = list;
        setPersonas(list);
        const first = list[0];
        if (first && !list.some((p) => p.id === actorId)) {
          actorId = first.id;
          setUserId(actorId);
        }
      }
      await load(actorId, roleOf(actorId), view, true);
    },
    [load, roleOf]
  );

  useEffect(() => {
    void connect(DEFAULT_PERSONA, "clinical");
  }, [connect]);

  const actions = useRecordActions(userId, record, () => load(userId, roleOf(userId), tab, false));

  const switchPersona = (nextId: string) => {
    const role = roleOf(nextId);
    const nextTab = canOpenTab(role, tab) ? tab : "clinical";
    setUserId(nextId);
    setTab(nextTab);
    clear("all");
    reset();
    void load(nextId, role, nextTab, true);
  };

  const openTab = (next: WorkspaceTab) => {
    setTab(next);
    dismissRejection();
    if (next !== "clinical") {
      clear(next);
      void load(userId, roleOf(userId), next, true);
    }
  };

  const refresh = () => void connect(userId, tab);

  return {
    personas,
    userId,
    activeUser: personas.find((p) => p.id === userId) ?? null,
    tab,
    patients: data.patients,
    encounters: data.encounters,
    orders: data.orders,
    claims: data.claims,
    auditLogs: data.auditLogs,
    isLoading: data.isLoading,
    lastEvent,
    rejection,
    dismissRejection,
    switchPersona,
    openTab,
    refresh,
    ...actions,
  };
}
