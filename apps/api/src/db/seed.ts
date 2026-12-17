import type { AuthUser, Encounter, Order, Patient, Claim } from "@hms/shared-types";
import { db } from "./turbodb/store.js";

export const DEMO_USERS: AuthUser[] = [
  { id: "u-front", email: "frontdesk@hms.local", name: "Maya Lin", role: "FRONT_DESK", department: "FRONT_DESK" },
  { id: "u-triage", email: "triage@hms.local", name: "Jordan Reyes", role: "TRIAGE_NURSE", department: "TRIAGE_ED" },
  { id: "u-doc", email: "dr.patel@hms.local", name: "Dr. Arjun Patel", role: "PHYSICIAN", department: "OUTPATIENT" },
  { id: "u-pharm", email: "pharmacy@hms.local", name: "Hannah Brooks", role: "PHARMACIST", department: "PHARMACY" },
  { id: "u-lab", email: "lab@hms.local", name: "Omar Hassan", role: "LAB_TECH", department: "LAB_RADIOLOGY" },
  { id: "u-bill", email: "billing@hms.local", name: "Claire Bennett", role: "BILLING_SPECIALIST", department: "BILLING" },
  { id: "u-deptadmin", email: "deptadmin@hms.local", name: "David Kim", role: "DEPT_ADMIN", department: "OUTPATIENT" },
  { id: "u-sysadmin", email: "admin@hms.local", name: "Elena Vance", role: "SYSTEM_ADMIN", department: "ADMIN" },
];

export function seedIfEmpty() {
  if (db.data.users.length > 0) return;

  const now = new Date().toISOString();
  const patients: Patient[] = [
    {
      id: "p-1001",
      mrn: "MRN-2026-0001",
      firstName: "Liam",
      lastName: "Carter",
      dob: "1988-04-12",
      phone: "555-0101",
      insuranceProvider: "BlueCross Demo",
      policyNumber: "BC-99281",
      allergies: ["Penicillin"],
      createdAt: now,
    },
    {
      id: "p-1002",
      mrn: "MRN-2026-0002",
      firstName: "Sophia",
      lastName: "Nguyen",
      dob: "1994-09-25",
      phone: "555-0102",
      insuranceProvider: "Aetna Demo",
      policyNumber: "AE-44102",
      allergies: [],
      createdAt: now,
    },
  ];

  const encounters: Encounter[] = [
    {
      id: "e-2001",
      patientId: "p-1001",
      department: "TRIAGE_ED",
      assignedPhysicianId: "u-doc",
      status: "TRIAGED",
      notes: "Patient presenting with persistent cough and mild fever.",
      diagnosisCodes: ["R05.9"],
      createdAt: now,
      updatedAt: now,
    },
  ];

  const orders: Order[] = [
    {
      id: "o-3001",
      encounterId: "e-2001",
      patientId: "p-1001",
      type: "LAB",
      details: "Complete Blood Count (CBC)",
      status: "PENDING",
      orderedBy: "u-doc",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "o-3002",
      encounterId: "e-2001",
      patientId: "p-1001",
      type: "RX",
      details: "Azithromycin 250mg PO daily x5 days",
      status: "PENDING",
      orderedBy: "u-doc",
      createdAt: now,
      updatedAt: now,
    },
  ];

  const claims: Claim[] = [
    {
      id: "c-4001",
      encounterId: "e-2001",
      patientId: "p-1001",
      amountCents: 24500,
      status: "DRAFT",
      payer: "BlueCross Demo",
      createdAt: now,
      updatedAt: now,
    },
  ];

  db.reset({
    users: DEMO_USERS,
    patients,
    triageRecords: [],
    encounters,
    orders,
    claims,
    auditLogs: [],
  });
}
