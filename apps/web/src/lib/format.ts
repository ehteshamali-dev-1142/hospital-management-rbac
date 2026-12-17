export function formatLabel(value: string): string {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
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

const TONES = {
  success: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  active: "border-sky-500/40 bg-sky-500/10 text-sky-300",
  waiting: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  danger: "border-rose-500/40 bg-rose-500/10 text-rose-300",
  neutral: "border-slate-700 bg-slate-800 text-slate-300",
};

const STATUS_TONES: Record<string, keyof typeof TONES> = {
  COMPLETED: "success",
  PAID: "success",
  IN_PROGRESS: "active",
  SUBMITTED: "active",
  CHECKED_IN: "waiting",
  TRIAGED: "waiting",
  PENDING: "waiting",
  DRAFT: "neutral",
  DENIED: "danger",
  CANCELLED: "danger",
};

export function statusTone(status: string): string {
  return TONES[STATUS_TONES[status] ?? "neutral"];
}
