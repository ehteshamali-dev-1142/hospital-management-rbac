import type { ClaimStatus, EncounterStatus, OrderStatus } from "@hms/shared-types";

const LABELS: Record<string, string> = {
  TRIAGE_ED: "Triage (ED)",
  LAB_RADIOLOGY: "Lab & radiology",
};

/** Sentence-case label for an API enum value. */
export function formatLabel(value: string): string {
  const words = value.toLowerCase().split("_").join(" ");
  return LABELS[value] ?? words.charAt(0).toUpperCase() + words.slice(1);
}

export function formatMoney(cents: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? iso
    : date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "medium" });
}

type AnyStatus = EncounterStatus | OrderStatus | ClaimStatus;

const STATUS_COLORS: Record<AnyStatus, string> = {
  COMPLETED: "text-ok",
  PAID: "text-ok",
  IN_PROGRESS: "text-accent",
  SUBMITTED: "text-accent",
  CHECKED_IN: "text-warn",
  TRIAGED: "text-warn",
  PENDING: "text-warn",
  DRAFT: "text-fg-2",
  DENIED: "text-danger",
  CANCELLED: "text-danger",
};

export function statusColor(status: AnyStatus): string {
  return STATUS_COLORS[status];
}
