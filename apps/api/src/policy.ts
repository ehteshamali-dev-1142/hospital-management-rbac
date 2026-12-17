import { hasPermission, type Action, type AuthUser, type OrderType } from "@hms/shared-types";

export interface PolicyContext {
  /** Omitted when the order does not exist; the route then answers 404. */
  orderType?: OrderType;
}

export interface PolicyDecision {
  allowed: boolean;
  reason: string;
}

/** Role matrix first, then rules that depend on the record being acted on. */
export function evaluatePermission(user: AuthUser, action: Action, context: PolicyContext = {}): PolicyDecision {
  const deny = (reason: string) => ({ allowed: false, reason });

  if (!hasPermission(user.role, action)) return deny(`Role ${user.role} is not permitted to perform ${action}`);

  if (action === "order:lab:fulfill" && context.orderType === "RX") {
    return deny("Prescriptions are dispensed by a pharmacist, not fulfilled by the lab");
  }
  if (action === "order:rx:dispense" && context.orderType && context.orderType !== "RX") {
    return deny("Only prescription orders can be dispensed");
  }

  return { allowed: true, reason: `Permitted via role ${user.role}` };
}
