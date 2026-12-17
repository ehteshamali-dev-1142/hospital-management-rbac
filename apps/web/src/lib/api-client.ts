import type {
  AuditLog,
  AuthUser,
  Claim,
  Encounter,
  Order,
  Patient,
} from "@hms/shared-types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export interface ApiResult<T> {
  ok: boolean;
  /** HTTP status, or 0 when the API could not be reached. */
  status: number;
  data?: T;
  /** Raw response body of a rejected request. */
  error?: unknown;
}

export interface NewPatient {
  firstName: string;
  lastName: string;
  dob: string;
  phone: string;
  insuranceProvider?: string;
  policyNumber?: string;
  allergies?: string[];
}

async function request<T>(
  path: string,
  userId?: string,
  init?: { method: "POST" | "PATCH"; body: unknown }
): Promise<ApiResult<T>> {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method: init?.method ?? "GET",
      body: init ? JSON.stringify(init.body) : undefined,
      headers: {
        ...(init ? { "Content-Type": "application/json" } : {}),
        ...(userId ? { "x-demo-user-id": userId } : {}),
      },
      cache: "no-store",
    });
    const json: unknown = await res.json().catch(() => ({}));
    return res.ok
      ? { ok: true, status: res.status, data: json as T }
      : { ok: false, status: res.status, error: json };
  } catch {
    return {
      ok: false,
      status: 0,
      error: { reason: `Cannot reach the API at ${API_BASE}. Is "npm run dev:api" running?` },
    };
  }
}

/** Turns any API error body (policy, state machine, or Zod) into one readable line. */
export function describeError(body: unknown, fallback: string): string {
  if (!body || typeof body !== "object") return fallback;
  const { reason, error, from, to } = body as Record<string, unknown>;
  if (typeof reason === "string") return reason;
  if (typeof error === "string") {
    return typeof from === "string" && typeof to === "string"
      ? `${error}: ${from} → ${to}`
      : error;
  }
  if (error && typeof error === "object") {
    const { formErrors = [], fieldErrors = {} } = error as {
      formErrors?: string[];
      fieldErrors?: Record<string, string[]>;
    };
    const parts = [
      ...formErrors,
      ...Object.entries(fieldErrors).map(([field, messages]) => `${field}: ${messages.join(", ")}`),
    ];
    if (parts.length) return parts.join("; ");
  }
  return fallback;
}

export const hmsApi = {
  getPersonas: () => request<{ users: AuthUser[] }>("/api/auth/personas"),

  getPatients: (userId: string) =>
    request<{ patients: Patient[] }>("/api/patients", userId),

  createPatient: (userId: string, payload: NewPatient) =>
    request<{ patient: Patient }>("/api/patients", userId, {
      method: "POST",
      body: payload,
    }),

  getEncounters: (userId: string) =>
    request<{ encounters: Encounter[] }>("/api/encounters", userId),

  updateEncounterStatus: (userId: string, id: string, status: Encounter["status"]) =>
    request<{ encounter: Encounter }>(`/api/encounters/${encodeURIComponent(id)}/status`, userId, {
      method: "PATCH",
      body: { status },
    }),

  getOrders: (userId: string) => request<{ orders: Order[] }>("/api/orders", userId),

  dispenseOrder: (userId: string, id: string, resultOrDispenseNote: string) =>
    request<{ order: Order }>(`/api/orders/${encodeURIComponent(id)}/dispense`, userId, {
      method: "PATCH",
      body: { resultOrDispenseNote },
    }),

  fulfillOrder: (userId: string, id: string, resultOrDispenseNote: string) =>
    request<{ order: Order }>(`/api/orders/${encodeURIComponent(id)}/fulfill`, userId, {
      method: "PATCH",
      body: { status: "COMPLETED", resultOrDispenseNote },
    }),

  getClaims: (userId: string) => request<{ claims: Claim[] }>("/api/claims", userId),

  updateClaimStatus: (userId: string, id: string, status: Claim["status"]) =>
    request<{ claim: Claim }>(`/api/claims/${encodeURIComponent(id)}/status`, userId, {
      method: "PATCH",
      body: { status },
    }),

  getAuditLogs: (userId: string) =>
    request<{ auditLogs: AuditLog[] }>("/api/audit", userId),
};
