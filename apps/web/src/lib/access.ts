import { hasPermission, type Action, type OrderType, type Role } from "@hms/shared-types";
import type { WorkspaceTab } from "@/hooks/types";

/**
 * What the workbench shows each role, read from the same permission table the
 * API enforces. This only decides what is on screen; the API still checks every
 * request.
 */
export function can(role: Role | undefined, action: Action): boolean {
  return role !== undefined && hasPermission(role, action);
}

/** The permission a tab needs. Every role has the clinical desk. */
const TAB_PERMISSION: Record<WorkspaceTab, Action | null> = {
  clinical: null,
  billing: "billing:read",
  audit: "audit:read",
};

export function canOpenTab(role: Role | undefined, tab: WorkspaceTab): boolean {
  const needed = TAB_PERMISSION[tab];
  return needed === null || can(role, needed);
}

/** Prescriptions are dispensed; lab and imaging orders are fulfilled. */
export function canCompleteOrder(role: Role | undefined, type: OrderType): boolean {
  return can(role, type === "RX" ? "order:rx:dispense" : "order:lab:fulfill");
}
