import type {
  AuditLog,
  AuthUser,
  Claim,
  Encounter,
  Order,
  Patient,
} from "@hms/shared-types";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export interface ApiResult<T> {
  ok: boolean;
  status: number;
  data?: T;
  error?: {
    error?: string;
    reason?: string;
    action?: string;
    role?: string;
    department?: string;
  };
}

async function request<T>(
  path: string,
  userId: string,
  init?: RequestInit
): Promise<ApiResult<T>> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "x-demo-user-id": userId,
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    return { ok: false, status: res.status, error: json };
  }
  return { ok: true, status: res.status, data: json as T };
}

export const hmsApi = {
  async getPersonas(): Promise<AuthUser[]> {
    const res = await fetch(`${API_BASE}/api/auth/personas`, {
      cache: "no-store",
    });
    if (!res.ok) return [];
    const json = await res.json();
    return json.users ?? [];
  },

  getPatients: (userId: string) =>
    request<{ patients: Patient[] }>("/api/patients", userId),

  createPatient: (
    userId: string,
    payload: {
      firstName: string;
      lastName: string;
      dob: string;
      phone: string;
      insuranceProvider?: string;
      policyNumber?: string;
      allergies?: string[];
    }
  ) =>
    request<{ patient: Patient }>("/api/patients", userId, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getEncounters: (userId: string) =>
    request<{ encounters: Encounter[] }>("/api/encounters", userId),

  updateEncounterStatus: (
    userId: string,
    encounterId: string,
    status: Encounter["status"]
  ) =>
    request<{ encounter: Encounter }>(
      `/api/encounters/${encounterId}/status`,
      userId,
      {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }
    ),

  getOrders: (userId: string) =>
    request<{ orders: Order[] }>("/api/orders", userId),

  dispenseOrder: (
    userId: string,
    orderId: string,
    resultOrDispenseNote: string
  ) =>
    request<{ order: Order }>(`/api/orders/${orderId}/dispense`, userId, {
      method: "PATCH",
      body: JSON.stringify({ resultOrDispenseNote }),
    }),

  fulfillLabOrder: (
    userId: string,
    orderId: string,
    status: Order["status"],
    resultOrDispenseNote: string
  ) =>
    request<{ order: Order }>(`/api/orders/${orderId}/fulfill`, userId, {
      method: "PATCH",
      body: JSON.stringify({ status, resultOrDispenseNote }),
    }),

  getClaims: (userId: string) =>
    request<{ claims: Claim[] }>("/api/claims", userId),

  updateClaimStatus: (
    userId: string,
    claimId: string,
    status: Claim["status"]
  ) =>
    request<{ claim: Claim }>(`/api/claims/${claimId}/status`, userId, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),

  getAuditLogs: (userId: string) =>
    request<{ auditLogs: AuditLog[] }>("/api/audit", userId),
};