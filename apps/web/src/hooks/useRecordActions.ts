import { useState } from "react";
import type { Claim, CreatePatientRequest, Encounter, Order } from "@hms/shared-types";
import { hmsApi, type ApiResult } from "@/lib/api-client";
import { formatLabel } from "@/lib/format";
import { errorMessage } from "@/lib/messages";
import type { NewEvent } from "./types";

/** Every write the workbench can make, each recorded and followed by a reload. */
export function useRecordActions(
  userId: string,
  record: (actorId: string, event: NewEvent) => void,
  reload: () => Promise<void>
) {
  const [isSubmitting, setIsSubmitting] = useState(false);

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
        record(userId, { action, status: res.status, ok: true, notify: true, ...describe(res.data) });
        await reload();
        return true;
      }
      record(userId, {
        action,
        status: res.status,
        ok: false,
        summary: errorMessage(res.status, res.error),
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

  const registerPatient = (patient: CreatePatientRequest) =>
    mutate("POST /api/patients", () => hmsApi.createPatient(userId, patient), ({ patient: p }) => ({
      summary: `Registered ${p.firstName} ${p.lastName} (${p.mrn})`,
      payload: p,
    }));

  const updateEncounter = (id: string, status: Encounter["status"]) =>
    mutate(
      `PATCH /api/encounters/${id}/status`,
      () => hmsApi.updateEncounterStatus(userId, id, status),
      ({ encounter }) => ({
        summary: `Encounter moved to ${formatLabel(encounter.status)}`,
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
        summary: `Claim marked ${formatLabel(claim.status).toLowerCase()}`,
        payload: claim,
      })
    );

  return { isSubmitting, reportInvalid, registerPatient, updateEncounter, completeOrder, updateClaim };
}
