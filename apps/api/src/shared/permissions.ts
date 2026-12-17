import type { Action, AuthUser, Department, Role } from "@hms/shared-types";

export const ROLE_PERMISSIONS: Record<Role, readonly Action[]> = {
  FRONT_DESK: [
    "patient:read",
    "patient:create",
    "patient:update",
    "encounter:create",
    "encounter:read",
  ],
  TRIAGE_NURSE: [
    "patient:read",
    "triage:create",
    "triage:read",
    "encounter:read",
    "encounter:update",
    "order:read",
  ],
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
  PHARMACIST: [
    "patient:read",
    "encounter:read",
    "order:read",
    "order:rx:dispense",
  ],
  LAB_TECH: [
    "patient:read",
    "encounter:read",
    "order:read",
    "order:lab:fulfill",
  ],
  BILLING_SPECIALIST: [
    "patient:read",
    "encounter:read",
    "order:read",
    "billing:read",
    "billing:create",
    "billing:submit",
    "billing:update_status",
  ],
  DEPT_ADMIN: [
    "patient:read",
    "encounter:read",
    "order:read",
    "billing:read",
    "audit:read",
    "admin:manage_staff",
  ],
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

export interface PolicyContext {
  targetDepartment?: Department;
  orderType?: "LAB" | "IMAGING" | "RX";
}

export interface PolicyDecision {
  allowed: boolean;
  reason: string;
}

export function evaluatePermission(
  user: AuthUser,
  action: Action,
  context: PolicyContext = {}
): PolicyDecision {
  const allowedActions = ROLE_PERMISSIONS[user.role] ?? [];
  if (!allowedActions.includes(action)) {
    return {
      allowed: false,
      reason: `Role ${user.role} is not permitted to perform ${action}`,
    };
  }

  // Department-level scoping for DEPT_ADMIN
  if (
    user.role === "DEPT_ADMIN" &&
    context.targetDepartment &&
    context.targetDepartment !== user.department
  ) {
    return {
      allowed: false,
      reason: `Department admin (${user.department}) cannot access department ${context.targetDepartment}`,
    };
  }

  // Order fulfillment specialty guard
  if (action === "order:lab:fulfill" && context.orderType === "RX") {
    return {
      allowed: false,
      reason: "Lab technicians cannot dispense RX orders",
    };
  }

  if (action === "order:rx:dispense" && context.orderType !== "RX") {
    return {
      allowed: false,
      reason: "Pharmacists can only dispense RX orders",
    };
  }

  return {
    allowed: true,
    reason: `Permitted via role ${user.role} in department ${user.department}`,
  };
}
