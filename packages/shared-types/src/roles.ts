import { z } from "zod";

export const DepartmentSchema = z.enum([
  "FRONT_DESK",
  "TRIAGE_ED",
  "OUTPATIENT",
  "INPATIENT",
  "PHARMACY",
  "LAB_RADIOLOGY",
  "BILLING",
  "ADMIN",
]);
export type Department = z.infer<typeof DepartmentSchema>;

export const RoleSchema = z.enum([
  "FRONT_DESK",
  "TRIAGE_NURSE",
  "PHYSICIAN",
  "PHARMACIST",
  "LAB_TECH",
  "BILLING_SPECIALIST",
  "DEPT_ADMIN",
  "SYSTEM_ADMIN",
]);
export type Role = z.infer<typeof RoleSchema>;

export const ActionSchema = z.enum([
  "patient:read",
  "patient:create",
  "patient:update",
  "triage:create",
  "triage:read",
  "encounter:read",
  "encounter:create",
  "encounter:update",
  "order:lab:create",
  "order:lab:fulfill",
  "order:rx:create",
  "order:rx:dispense",
  "order:read",
  "billing:read",
  "billing:create",
  "billing:submit",
  "billing:update_status",
  "audit:read",
  "admin:manage_staff",
  "admin:manage_rbac",
]);
export type Action = z.infer<typeof ActionSchema>;

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  department: Department;
}
