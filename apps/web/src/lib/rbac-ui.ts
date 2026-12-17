import type { Action, Role } from "@hms/shared-types";

// UI affordance hints only — server-side Hono RBAC middleware is the true enforcement boundary.
const UI_ROLE_ACTIONS: Record<Role, readonly Action[]> = {
  FRONT_DESK: ["patient:read", "patient:create", "encounter:read", "encounter:create"],
  TRIAGE_NURSE: ["patient:read", "triage:create", "encounter:read", "encounter:update", "order:read"],
  PHYSICIAN: ["patient:read", "encounter:read", "encounter:create", "encounter:update", "order:lab:create", "order:rx:create", "order:read"],
  PHARMACIST: ["patient:read", "encounter:read", "order:read", "order:rx:dispense"],
  LAB_TECH: ["patient:read", "encounter:read", "order:read", "order:lab:fulfill"],
  BILLING_SPECIALIST: ["patient:read", "encounter:read", "order:read", "billing:read", "billing:submit", "billing:update_status"],
  DEPT_ADMIN: ["patient:read", "encounter:read", "order:read", "billing:read", "audit:read", "admin:manage_staff"],
  SYSTEM_ADMIN: ["patient:read", "triage:read", "encounter:read", "order:read", "billing:read", "audit:read", "admin:manage_staff", "admin:manage_rbac"],
};

export function hasUiHint(role: Role, action: Action): boolean {
  return (UI_ROLE_ACTIONS[role] ?? []).includes(action);
}