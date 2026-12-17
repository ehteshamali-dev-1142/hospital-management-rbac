import { z } from "zod";
import { ActionSchema, DepartmentSchema, RoleSchema } from "./roles";

export const EncounterStatusSchema = z.enum([
  "CHECKED_IN",
  "TRIAGED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
]);
export type EncounterStatus = z.infer<typeof EncounterStatusSchema>;

export const OrderStatusSchema = z.enum([
  "PENDING",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
]);
export type OrderStatus = z.infer<typeof OrderStatusSchema>;

export const ClaimStatusSchema = z.enum([
  "DRAFT",
  "SUBMITTED",
  "PAID",
  "DENIED",
]);
export type ClaimStatus = z.infer<typeof ClaimStatusSchema>;

export const OrderTypeSchema = z.enum(["LAB", "IMAGING", "RX"]);
export type OrderType = z.infer<typeof OrderTypeSchema>;

export const PatientSchema = z.object({
  id: z.string(),
  mrn: z.string(),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  dob: z.string(),
  phone: z.string(),
  insuranceProvider: z.string().optional(),
  policyNumber: z.string().optional(),
  allergies: z.array(z.string()).default([]),
  createdAt: z.string(),
});
export type Patient = z.infer<typeof PatientSchema>;

export const TriageRecordSchema = z.object({
  id: z.string(),
  patientId: z.string(),
  encounterId: z.string(),
  acuityLevel: z.number().int().min(1).max(5), // 1 = Resuscitation, 5 = Non-urgent
  chiefComplaint: z.string().min(1),
  vitals: z.object({
    bloodPressure: z.string(),
    heartRate: z.number(),
    temperatureF: z.number(),
    spo2: z.number(),
  }),
  recordedBy: z.string(),
  recordedAt: z.string(),
});
export type TriageRecord = z.infer<typeof TriageRecordSchema>;

export const EncounterSchema = z.object({
  id: z.string(),
  patientId: z.string(),
  department: DepartmentSchema,
  assignedPhysicianId: z.string().optional(),
  status: EncounterStatusSchema,
  notes: z.string().default(""),
  diagnosisCodes: z.array(z.string()).default([]),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Encounter = z.infer<typeof EncounterSchema>;

export const OrderSchema = z.object({
  id: z.string(),
  encounterId: z.string(),
  patientId: z.string(),
  type: OrderTypeSchema,
  details: z.string().min(1),
  status: OrderStatusSchema,
  resultOrDispenseNote: z.string().optional(),
  orderedBy: z.string(),
  fulfilledBy: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Order = z.infer<typeof OrderSchema>;

export const ClaimSchema = z.object({
  id: z.string(),
  encounterId: z.string(),
  patientId: z.string(),
  amountCents: z.number().int().nonnegative(),
  status: ClaimStatusSchema,
  payer: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Claim = z.infer<typeof ClaimSchema>;

export const AuditLogSchema = z.object({
  id: z.string(),
  actorId: z.string(),
  actorName: z.string().optional(),
  actorRole: RoleSchema,
  actorDepartment: DepartmentSchema,
  action: z.string(),
  resourceType: z.string(),
  resourceId: z.string().optional(),
  /** The permission that was checked. */
  permission: ActionSchema.optional(),
  /** The RBAC decision only. A request can be allowed and still fail, see statusCode. */
  allowed: z.boolean(),
  statusCode: z.number().int().optional(),
  reason: z.string().optional(),
  timestamp: z.string(),
});
export type AuditLog = z.infer<typeof AuditLogSchema>;
