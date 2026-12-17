import type { Action, Role } from "./roles";

/**
 * The RBAC matrix. The API enforces it; the web app reads the same table to
 * hint at what a role can do, so the two cannot drift apart.
 */
export const ROLE_PERMISSIONS: Record<Role, readonly Action[]> = {
  FRONT_DESK: ["patient:read", "patient:create", "patient:update", "encounter:create", "encounter:read"],
  TRIAGE_NURSE: ["patient:read", "triage:create", "triage:read", "encounter:read", "encounter:update", "order:read"],
  PHYSICIAN: [
    "patient:read",
    "triage:read",
    "encounter:read",
    "encounter:create",
    "encounter:update",
    "order:lab:create",
    "order:rx:create",
    "order:read",
  ],
  PHARMACIST: ["patient:read", "encounter:read", "order:read", "order:rx:dispense"],
  LAB_TECH: ["patient:read", "encounter:read", "order:read", "order:lab:fulfill"],
  BILLING_SPECIALIST: [
    "patient:read",
    "encounter:read",
    "order:read",
    "billing:read",
    "billing:create",
    "billing:submit",
    "billing:update_status",
  ],
  DEPT_ADMIN: ["patient:read", "encounter:read", "order:read", "billing:read", "audit:read", "admin:manage_staff"],
  SYSTEM_ADMIN: [
    "patient:read",
    "triage:read",
    "encounter:read",
    "order:read",
    "billing:read",
    "audit:read",
    "admin:manage_staff",
    "admin:manage_rbac",
  ],
};

export function hasPermission(role: Role, action: Action): boolean {
  return ROLE_PERMISSIONS[role].includes(action);
}
