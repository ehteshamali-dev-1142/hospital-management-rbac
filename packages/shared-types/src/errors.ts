import type { Action } from "./roles";

export type ErrorCode =
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "VALIDATION_FAILED"
  | "NOT_FOUND"
  | "INVALID_TRANSITION"
  | "CONFLICT"
  | "PAYLOAD_TOO_LARGE"
  | "INTERNAL";

export interface ApiError {
  code: ErrorCode;
  message: string;
  /** Field-level problems, for VALIDATION_FAILED. */
  details?: Record<string, string[]>;
  /** The permission that was refused, for FORBIDDEN. */
  action?: Action;
  /** For INVALID_TRANSITION. */
  from?: string;
  to?: string;
  allowed?: readonly string[];
}

/** Every non-2xx response from the API has this body. */
export interface ApiErrorResponse {
  error: ApiError;
}
