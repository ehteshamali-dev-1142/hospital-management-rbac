import type { Action, ApiError, ApiErrorResponse, AuditLog } from "@hms/shared-types";
import { formatLabel } from "./format";

/** Plain-language wording for staff. The raw response stays in the API trace. */

const FIELD_LABELS: Record<string, string> = {
  firstName: "First name",
  lastName: "Last name",
  dob: "Date of birth",
  phone: "Phone",
  insuranceProvider: "Insurer",
  policyNumber: "Policy number",
  allergies: "Allergies",
  resultOrDispenseNote: "Note",
};

function invalidMessage(details: ApiError["details"]): string {
  const problems = Object.entries(details ?? {}).map(
    ([field, issues]) => `${FIELD_LABELS[field.split(".")[0] ?? ""] ?? "Entry"}: ${issues.join(", ")}`
  );
  return problems.length ? `${problems.join(". ")}.` : "Check the details and try again.";
}

export function errorMessage(status: number, body: unknown): string {
  if (status === 0) return "We can't reach the hospital system. Check your connection and try again.";
  const error = (body as Partial<ApiErrorResponse> | undefined)?.error;
  switch (error?.code) {
    case "FORBIDDEN":
      return "Your role isn't permitted to do that.";
    case "VALIDATION_FAILED":
      return invalidMessage(error.details);
    case "NOT_FOUND":
      return "That record is no longer available. Refresh and try again.";
    case "CONFLICT":
      return error.message;
    case "INVALID_TRANSITION": {
      const { from, to, allowed } = error;
      if (!from || !to) return "That change isn't possible from the current stage.";
      const next = allowed?.length
        ? `Possible next: ${allowed.map(formatLabel).join(" or ")}.`
        : "It is closed and can't change.";
      return `Can't move from ${formatLabel(from)} to ${formatLabel(to)}. ${next}`;
    }
    default:
      return "Something went wrong. Please try again.";
  }
}

const ACTIVITY: Record<Action, string> = {
  "patient:read": "View patient records",
  "patient:create": "Register a patient",
  "patient:update": "Update a patient record",
  "triage:create": "Record triage",
  "triage:read": "View triage records",
  "encounter:create": "Start an encounter",
  "encounter:read": "View encounters",
  "encounter:update": "Update an encounter stage",
  "order:lab:create": "Order a lab test",
  "order:rx:create": "Write a prescription",
  "order:read": "View lab and pharmacy orders",
  "order:rx:dispense": "Dispense a prescription",
  "order:lab:fulfill": "Complete a lab or imaging order",
  "billing:read": "View claims",
  "billing:create": "Create a claim",
  "billing:submit": "Submit a claim",
  "billing:update_status": "Update a claim",
  "audit:read": "View the audit trail",
  "admin:manage_staff": "Manage staff",
  "admin:manage_rbac": "Manage roles",
};

/** What the person tried to do, naming the record if there was one. */
export function auditActivity(log: AuditLog): string {
  const activity = log.permission ? ACTIVITY[log.permission] : "System activity";
  return log.resourceId ? `${activity} (${log.resourceId})` : activity;
}

/** Why an entry needs attention, or null for an ordinary allowed action. */
export function auditNote(log: AuditLog): string | null {
  if (!log.allowed) {
    // Record-based rules are already written for people; the role matrix is not.
    return !log.reason || log.reason.startsWith("Role ")
      ? `${formatLabel(log.actorRole)} is not permitted to do this`
      : log.reason;
  }
  return log.statusCode && log.statusCode >= 400 ? "Permitted, but the change was not completed" : null;
}
