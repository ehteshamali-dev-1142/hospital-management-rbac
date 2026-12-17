import type {
  ApiErrorResponse,
  AuditLog,
  AuthUser,
  Claim,
  CreatePatientRequest,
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
      error: {
        error: { code: "INTERNAL", message: `Cannot reach the API at ${API_BASE}. Is "npm run dev:api" running?` },
      },
    };
  }
}

/** The message from the API's error body, or the fallback if there is none. */
export function describeError(body: unknown, fallback: string): string {
  return (body as Partial<ApiErrorResponse> | undefined)?.error?.message ?? fallback;
}

export const hmsApi = {
  getPersonas: () => request<{ users: AuthUser[] }>("/api/auth/personas"),

  getPatients: (userId: string) =>
    request<{ patients: Patient[] }>("/api/patients", userId),

  createPatient: (userId: string, payload: CreatePatientRequest) =>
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
