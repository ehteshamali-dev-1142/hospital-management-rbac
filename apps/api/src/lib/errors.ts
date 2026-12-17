import type { ApiError, ErrorCode } from "@hms/shared-types";

type Status = 400 | 401 | 403 | 404 | 409 | 413 | 500;

const STATUS_BY_CODE: Record<ErrorCode, Status> = {
  VALIDATION_FAILED: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  INVALID_TRANSITION: 409,
  CONFLICT: 409,
  PAYLOAD_TOO_LARGE: 413,
  INTERNAL: 500,
};

/** Thrown anywhere in a request; app.onError turns it into the standard body. */
export class HttpError extends Error {
  readonly status: Status;

  constructor(
    code: ErrorCode,
    message: string,
    readonly extra: Omit<ApiError, "code" | "message"> = {}
  ) {
    super(message);
    this.status = STATUS_BY_CODE[code];
    this.body = { code, message, ...extra };
  }

  readonly body: ApiError;
}

export const notFound = (what: string) => new HttpError("NOT_FOUND", `${what} not found`);

export const concurrentChange = () =>
  new HttpError("CONFLICT", "Record was changed by another request. Refresh and try again.");
