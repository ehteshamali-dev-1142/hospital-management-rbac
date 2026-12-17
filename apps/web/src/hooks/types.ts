export type WorkspaceTab = "clinical" | "billing" | "audit";

/** A list fetched from the API, and why it is empty if it is. */
export interface Resource<T> {
  state: "loading" | "ready" | "forbidden" | "error";
  items: T[];
}

/** One request and its outcome, shown in the banner and the inspector. */
export interface RequestEvent {
  time: string;
  actor: string;
  action: string;
  status: number;
  ok: boolean;
  summary: string;
  payload: unknown;
}

export type NewEvent = Omit<RequestEvent, "time" | "actor">;
