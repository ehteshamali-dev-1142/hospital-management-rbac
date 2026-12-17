"use client";

import React, { useCallback, useEffect, useState } from "react";
import type {
  AuditLog,
  AuthUser,
  Claim,
  Encounter,
  Order,
  Patient,
} from "@hms/shared-types";
import { hmsApi, type ApiResult } from "../lib/api-client";

interface InspectorEvent {
  id: string;
  label: string;
  status: number;
  ok: boolean;
  detail: string;
  at: string;
}

export default function HmsWorkbenchPage() {
  const [personas, setPersonas] = useState<AuthUser[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>("u-doc");

  const [patients, setPatients] = useState<Patient[] | null>(null);
  const [encounters, setEncounters] = useState<Encounter[] | null>(null);
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [claims, setClaims] = useState<Claim[] | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLog[] | null>(null);

  const [lastBlocked, setLastBlocked] = useState<ApiResult<unknown> | null>(null);
  const [inspector, setInspector] = useState<InspectorEvent[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [dob, setDob] = useState("1992-06-15");
  const [phone, setPhone] = useState("555-0199");

  const activeUser = personas.find((p) => p.id === selectedUserId) ?? null;

  const recordEvent = useCallback((label: string, res: ApiResult<unknown>) => {
    const detail = res.ok
      ? `Allowed (${res.status})`
      : `${res.error?.error ?? "Denied"} (${res.status}) — ${res.error?.reason ?? ""}`;

    if (!res.ok) {
      setLastBlocked(res);
    }

    setInspector((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        label,
        status: res.status,
        ok: res.ok,
        detail,
        at: new Date().toLocaleTimeString(),
      },
      ...prev.slice(0, 14),
    ]);
  }, []);

  const refreshAllForPersona = useCallback(async (userId: string) => {
    setLoading(true);
    setLastBlocked(null);

    const [pRes, eRes, oRes, cRes, aRes] = await Promise.all([
      hmsApi.getPatients(userId),
      hmsApi.getEncounters(userId),
      hmsApi.getOrders(userId),
      hmsApi.getClaims(userId),
      hmsApi.getAuditLogs(userId),
    ]);

    setPatients(pRes.ok ? pRes.data?.patients ?? [] : null);
    setEncounters(eRes.ok ? eRes.data?.encounters ?? [] : null);
    setOrders(oRes.ok ? oRes.data?.orders ?? [] : null);
    setClaims(cRes.ok ? cRes.data?.claims ?? [] : null);
    setAuditLogs(aRes.ok ? aRes.data?.auditLogs ?? [] : null);

    const denied = [pRes, eRes, oRes, cRes, aRes].filter((r) => !r.ok);
    if (denied.length > 0) {
      setLastBlocked(denied[0]);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    hmsApi.getPersonas().then((list) => {
      setPersonas(list);
      if (list.length > 0 && !list.some((u) => u.id === selectedUserId)) {
        setSelectedUserId(list[0].id);
      }
    });
  }, [selectedUserId]);

  useEffect(() => {
    if (selectedUserId) {
      refreshAllForPersona(selectedUserId);
    }
  }, [selectedUserId, refreshAllForPersona]);

  async function handleCreatePatient(e: React.FormEvent) {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim()) return;
    const res = await hmsApi.createPatient(selectedUserId, {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      dob,
      phone,
      allergies: [],
    });
    recordEvent("POST /api/patients", res);
    if (res.ok) {
      setFirstName("");
      setLastName("");
      await refreshAllForPersona(selectedUserId);
    }
  }

  async function handleDispenseRx(orderId: string) {
    const res = await hmsApi.dispenseOrder(
      selectedUserId,
      orderId,
      "Dispensed per prescription; counseling completed."
    );
    recordEvent(`PATCH /api/orders/${orderId}/dispense`, res);
    await refreshAllForPersona(selectedUserId);
  }

  async function handleSubmitClaim(claimId: string) {
    const res = await hmsApi.updateClaimStatus(
      selectedUserId,
      claimId,
      "SUBMITTED"
    );
    recordEvent(`PATCH /api/claims/${claimId}/status (SUBMITTED)`, res);
    await refreshAllForPersona(selectedUserId);
  }

  return (
    <main style={{ maxWidth: 1280, margin: "0 auto", padding: "24px 20px" }}>
      <header
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 16,
          paddingBottom: 16,
          borderBottom: "1px solid #21262d",
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: 24 }}>
            ClinicalOps HMS — Multi-Department RBAC Workbench
          </h1>
          <p style={{ margin: "4px 0 0", color: "#8b949e", fontSize: 14 }}>
            Demo clinical environment with synthetic data. Switch staff personas to
            test role &amp; department enforcement live.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <label htmlFor="persona-select" style={{ fontSize: 13, color: "#8b949e" }}>
            Active Persona:
          </label>
          <select
            id="persona-select"
            value={selectedUserId}
            onChange={(e) => setSelectedUserId(e.target.value)}
            style={{
              padding: "8px 12px",
              borderRadius: 8,
              backgroundColor: "#161b22",
              color: "#e6edf3",
              border: "1px solid #30363d",
              fontSize: 14,
            }}
          >
            {personas.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} — {u.role} ({u.department})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => refreshAllForPersona(selectedUserId)}
            style={{
              padding: "8px 12px",
              borderRadius: 8,
              backgroundColor: "#1f6feb",
              color: "#fff",
              border: "none",
              cursor: "pointer",
              fontSize: 13,
            }}
          >
            {loading ? "Syncing..." : "Refresh"}
          </button>
        </div>
      </header>

      {activeUser && (
        <section
          style={{
            marginTop: 16,
            padding: 14,
            borderRadius: 10,
            backgroundColor: "#161b22",
            border: "1px solid #30363d",
            display: "flex",
            flexWrap: "wrap",
            gap: 24,
            fontSize: 14,
          }}
        >
          <div>
            <strong>User:</strong> {activeUser.name} ({activeUser.email})
          </div>
          <div>
            <strong>Role:</strong> <code>{activeUser.role}</code>
          </div>
          <div>
            <strong>Department:</strong> <code>{activeUser.department}</code>
          </div>
        </section>
      )}

      {lastBlocked && (
        <section
          style={{
            marginTop: 14,
            padding: 14,
            borderRadius: 10,
            backgroundColor: "#2d1215",
            border: "1px solid #f85149",
            fontSize: 13,
          }}
        >
          <strong>RBAC Policy Enforcement ({lastBlocked.status}):</strong>{" "}
          {lastBlocked.error?.reason ?? "Access restricted for active role."}
        </section>
      )}

      <div
        style={{
          marginTop: 20,
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))",
          gap: 16,
        }}
      >
        <Card title="Patients (Front Desk / Clinical)">
          {patients === null ? (
            <RestrictedText label="Patients list" />
          ) : (
            <>
              <ul style={{ margin: "0 0 12px", paddingLeft: 18, fontSize: 13 }}>
                {patients.map((p) => (
                  <li key={p.id} style={{ marginBottom: 6 }}>
                    <strong>{p.firstName} {p.lastName}</strong> ({p.mrn}) — DOB:{" "}
                    {p.dob}
                  </li>
                ))}
              </ul>
              <form
                onSubmit={handleCreatePatient}
                style={{ display: "flex", flexWrap: "wrap", gap: 8 }}
              >
                <input
                  placeholder="First name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  style={inputStyle}
                />
                <input
                  placeholder="Last name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  style={inputStyle}
                />
                <input
                  type="date"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  style={inputStyle}
                />
                <input
                  placeholder="Phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  style={inputStyle}
                />
                <button type="submit" style={btnStyle}>
                  + Register Patient
                </button>
              </form>
            </>
          )}
        </Card>

        <Card title="Encounters & Care Flow">
          {encounters === null ? (
            <RestrictedText label="Encounters" />
          ) : (
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13 }}>
              {encounters.map((enc) => (
                <li key={enc.id} style={{ marginBottom: 8 }}>
                  <strong>{enc.id}</strong> — Dept: <code>{enc.department}</code>{" "}
                  — Status: <code>{enc.status}</code>
                  <div style={{ color: "#8b949e" }}>{enc.notes}</div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Orders (Lab & Pharmacy)">
          {orders === null ? (
            <RestrictedText label="Orders" />
          ) : (
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13 }}>
              {orders.map((ord) => (
                <li key={ord.id} style={{ marginBottom: 10 }}>
                  <strong>[{ord.type}]</strong> {ord.details} —{" "}
                  <code>{ord.status}</code>
                  {ord.resultOrDispenseNote && (
                    <div style={{ color: "#7ee787" }}>
                      Note: {ord.resultOrDispenseNote}
                    </div>
                  )}
                  {ord.type === "RX" && ord.status !== "COMPLETED" && (
                    <div style={{ marginTop: 4 }}>
                      <button
                        type="button"
                        onClick={() => handleDispenseRx(ord.id)}
                        style={btnStyle}
                      >
                        Dispense RX (Pharmacist)
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Billing & Insurance Claims">
          {claims === null ? (
            <RestrictedText label="Claims" />
          ) : (
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13 }}>
              {claims.map((cl) => (
                <li key={cl.id} style={{ marginBottom: 10 }}>
                  <strong>{cl.id}</strong> — {cl.payer} — $
                  {(cl.amountCents / 100).toFixed(2)} —{" "}
                  <code>{cl.status}</code>
                  {cl.status === "DRAFT" && (
                    <div style={{ marginTop: 4 }}>
                      <button
                        type="button"
                        onClick={() => handleSubmitClaim(cl.id)}
                        style={btnStyle}
                      >
                        Submit Claim (Billing)
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Immutable Audit Trail (Admin Only)">
          {auditLogs === null ? (
            <RestrictedText label="Audit logs" />
          ) : (
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12 }}>
              {auditLogs.slice(0, 8).map((log) => (
                <li key={log.id} style={{ marginBottom: 6 }}>
                  <code>{log.actorRole}</code> → <code>{log.action}</code> —{" "}
                  <span style={{ color: log.allowed ? "#7ee787" : "#f85149" }}>
                    {log.allowed ? "ALLOW" : "DENY"}
                  </span>{" "}
                  ({log.reason})
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Live Request & Policy Inspector">
          {inspector.length === 0 ? (
            <p style={{ margin: 0, color: "#8b949e", fontSize: 13 }}>
              Perform an action or switch personas to inspect API status codes
              and policy decisions.
            </p>
          ) : (
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12 }}>
              {inspector.map((ev) => (
                <li key={ev.id} style={{ marginBottom: 6 }}>
                  <span style={{ color: "#8b949e" }}>[{ev.at}]</span>{" "}
                  <strong>{ev.label}</strong>:{" "}
                  <span style={{ color: ev.ok ? "#7ee787" : "#f85149" }}>
                    {ev.detail}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </main>
  );
}

function Card({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section
      style={{
        padding: 16,
        borderRadius: 10,
        backgroundColor: "#161b22",
        border: "1px solid #30363d",
      }}
    >
      <h2 style={{ margin: "0 0 12px", fontSize: 16 }}>{title}</h2>
      {children}
    </section>
  );
}

function RestrictedText({ label }: { label: string }) {
  return (
    <p style={{ margin: 0, color: "#f85149", fontSize: 13 }}>
      403 Forbidden — {label} hidden/restricted for active role.
    </p>
  );
}

const inputStyle: React.CSSProperties = {
  padding: "6px 10px",
  borderRadius: 6,
  backgroundColor: "#0d1117",
  color: "#e6edf3",
  border: "1px solid #30363d",
  fontSize: 13,
  flex: "1 1 110px",
};

const btnStyle: React.CSSProperties = {
  padding: "6px 10px",
  borderRadius: 6,
  backgroundColor: "#238636",
  color: "#fff",
  border: "none",
  cursor: "pointer",
  fontSize: 12,
};