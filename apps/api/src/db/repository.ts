import type { InValue, Row } from "@libsql/client";
import type {
  AuditLog,
  AuthUser,
  Claim,
  Encounter,
  Order,
  Patient,
} from "@hms/shared-types";
import { client } from "./client.js";

const text = (row: Row, column: string) => String(row[column]);
const optional = (row: Row, column: string) =>
  row[column] == null ? undefined : String(row[column]);
const list = (row: Row, column: string): string[] => JSON.parse(text(row, column));

async function query<T>(map: (row: Row) => T, sql: string, args: InValue[] = []) {
  const result = await client.execute({ sql, args });
  return result.rows.map(map);
}

async function queryOne<T>(map: (row: Row) => T, sql: string, args: InValue[]) {
  return (await query(map, sql, args))[0];
}

const toUser = (r: Row): AuthUser => ({
  id: text(r, "id"),
  email: text(r, "email"),
  name: text(r, "name"),
  role: text(r, "role") as AuthUser["role"],
  department: text(r, "department") as AuthUser["department"],
});

const toPatient = (r: Row): Patient => ({
  id: text(r, "id"),
  mrn: text(r, "mrn"),
  firstName: text(r, "first_name"),
  lastName: text(r, "last_name"),
  dob: text(r, "dob"),
  phone: text(r, "phone"),
  insuranceProvider: optional(r, "insurance_provider"),
  policyNumber: optional(r, "policy_number"),
  allergies: list(r, "allergies"),
  createdAt: text(r, "created_at"),
});

const toEncounter = (r: Row): Encounter => ({
  id: text(r, "id"),
  patientId: text(r, "patient_id"),
  department: text(r, "department") as Encounter["department"],
  assignedPhysicianId: optional(r, "assigned_physician_id"),
  status: text(r, "status") as Encounter["status"],
  notes: text(r, "notes"),
  diagnosisCodes: list(r, "diagnosis_codes"),
  createdAt: text(r, "created_at"),
  updatedAt: text(r, "updated_at"),
});

const toOrder = (r: Row): Order => ({
  id: text(r, "id"),
  encounterId: text(r, "encounter_id"),
  patientId: text(r, "patient_id"),
  type: text(r, "type") as Order["type"],
  details: text(r, "details"),
  status: text(r, "status") as Order["status"],
  resultOrDispenseNote: optional(r, "result_or_dispense_note"),
  orderedBy: text(r, "ordered_by"),
  fulfilledBy: optional(r, "fulfilled_by"),
  createdAt: text(r, "created_at"),
  updatedAt: text(r, "updated_at"),
});

const toClaim = (r: Row): Claim => ({
  id: text(r, "id"),
  encounterId: text(r, "encounter_id"),
  patientId: text(r, "patient_id"),
  amountCents: Number(r.amount_cents),
  status: text(r, "status") as Claim["status"],
  payer: text(r, "payer"),
  createdAt: text(r, "created_at"),
  updatedAt: text(r, "updated_at"),
});

const toAuditLog = (r: Row): AuditLog => ({
  id: text(r, "id"),
  actorId: text(r, "actor_id"),
  actorRole: text(r, "actor_role") as AuditLog["actorRole"],
  actorDepartment: text(r, "actor_department") as AuditLog["actorDepartment"],
  action: text(r, "action"),
  resourceType: text(r, "resource_type"),
  resourceId: optional(r, "resource_id"),
  actorName: optional(r, "actor_name"),
  permission: optional(r, "permission") as AuditLog["permission"],
  statusCode: r.status_code == null ? undefined : Number(r.status_code),
  allowed: Number(r.allowed) === 1,
  reason: optional(r, "reason"),
  timestamp: text(r, "timestamp"),
});

export const users = {
  list: () => query(toUser, "SELECT * FROM users ORDER BY rowid"),
  find: (id: string) => queryOne(toUser, "SELECT * FROM users WHERE id = ?", [id]),
};

export const patients = {
  list: () => query(toPatient, "SELECT * FROM patients ORDER BY created_at DESC, rowid"),
  find: (id: string) => queryOne(toPatient, "SELECT * FROM patients WHERE id = ?", [id]),
  /** Returns false when the MRN is already taken, so the caller can pick another. */
  async insert(p: Patient) {
    const result = await client.execute({
      sql: `INSERT INTO patients
              (id, mrn, first_name, last_name, dob, phone, insurance_provider, policy_number, allergies, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(mrn) DO NOTHING`,
      args: [
        p.id, p.mrn, p.firstName, p.lastName, p.dob, p.phone,
        p.insuranceProvider ?? null, p.policyNumber ?? null,
        JSON.stringify(p.allergies), p.createdAt,
      ],
    });
    return result.rowsAffected === 1;
  },
};

export const encounters = {
  list: () => query(toEncounter, "SELECT * FROM encounters ORDER BY created_at DESC, rowid"),
  find: (id: string) => queryOne(toEncounter, "SELECT * FROM encounters WHERE id = ?", [id]),
  async insert(e: Encounter) {
    await client.execute({
      sql: `INSERT INTO encounters
              (id, patient_id, department, assigned_physician_id, status, notes, diagnosis_codes, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        e.id, e.patientId, e.department, e.assignedPhysicianId ?? null, e.status,
        e.notes, JSON.stringify(e.diagnosisCodes), e.createdAt, e.updatedAt,
      ],
    });
  },
  // The status updates below only apply if the row still has the status the
  // caller validated against; otherwise they return undefined.
  updateStatus: (id: string, from: Encounter["status"], to: Encounter["status"]) =>
    queryOne(
      toEncounter,
      "UPDATE encounters SET status = ?, updated_at = ? WHERE id = ? AND status = ? RETURNING *",
      [to, new Date().toISOString(), id, from]
    ),
};

export const orders = {
  list: () => query(toOrder, "SELECT * FROM orders ORDER BY created_at DESC, rowid"),
  find: (id: string) => queryOne(toOrder, "SELECT * FROM orders WHERE id = ?", [id]),
  fulfill: (id: string, from: Order["status"], to: Order["status"], note: string, userId: string) =>
    queryOne(
      toOrder,
      `UPDATE orders SET status = ?, result_or_dispense_note = ?, fulfilled_by = ?, updated_at = ?
       WHERE id = ? AND status = ? RETURNING *`,
      [to, note, userId, new Date().toISOString(), id, from]
    ),
};

export const claims = {
  list: () => query(toClaim, "SELECT * FROM claims ORDER BY created_at DESC, rowid"),
  find: (id: string) => queryOne(toClaim, "SELECT * FROM claims WHERE id = ?", [id]),
  updateStatus: (id: string, from: Claim["status"], to: Claim["status"]) =>
    queryOne(
      toClaim,
      "UPDATE claims SET status = ?, updated_at = ? WHERE id = ? AND status = ? RETURNING *",
      [to, new Date().toISOString(), id, from]
    ),
};

export const auditLogs = {
  latest: (limit = 100) =>
    query(toAuditLog, "SELECT * FROM audit_logs ORDER BY timestamp DESC, rowid DESC LIMIT ?", [limit]),
  async append(log: AuditLog) {
    await client.execute({
      sql: `INSERT INTO audit_logs
              (id, actor_id, actor_role, actor_department, action, resource_type, resource_id, allowed, reason, timestamp,
               actor_name, permission, status_code)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        log.id, log.actorId, log.actorRole, log.actorDepartment, log.action, log.resourceType,
        log.resourceId ?? null, log.allowed ? 1 : 0, log.reason ?? null, log.timestamp,
        log.actorName ?? null, log.permission ?? null, log.statusCode ?? null,
      ],
    });
  },
};
