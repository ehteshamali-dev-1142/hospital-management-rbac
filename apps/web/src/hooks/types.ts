export type WorkspaceTab = "clinical" | "billing" | "audit";

/** A list fetched from the API, and why it is empty if it is. */
export interface Resource<T> {
  state: "loading" | "ready" | "error";
  items: T[];
}

/** One request and its outcome, for notifications and the developer trace. */
export interface RequestEvent {
  time: string;
  actor: string;
  action: string;
  status: number;
  ok: boolean;
  /** Plain language, safe to show staff. */
  summary: string;
  /** Show a success message. Failures are always shown. */
  notify?: boolean;
  payload: unknown;
}

export type NewEvent = Omit<RequestEvent, "time" | "actor">;
