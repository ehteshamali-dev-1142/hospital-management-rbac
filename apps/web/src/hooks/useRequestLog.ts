import { useCallback, useState } from "react";
import type { NewEvent, RequestEvent } from "./types";

/** Keeps the latest request outcome, and the latest failure until dismissed. */
export function useRequestLog() {
  const [lastEvent, setLastEvent] = useState<RequestEvent | null>(null);
  const [rejection, setRejection] = useState<RequestEvent | null>(null);

  const record = useCallback((actor: string, event: NewEvent) => {
    const full: RequestEvent = { ...event, actor, time: new Date().toLocaleTimeString() };
    setLastEvent(full);
    setRejection(full.ok ? null : full);
  }, []);

  const dismissRejection = useCallback(() => setRejection(null), []);

  /** Forgets both, so one persona's records are never shown to the next. */
  const reset = useCallback(() => {
    setLastEvent(null);
    setRejection(null);
  }, []);

  return { lastEvent, rejection, record, dismissRejection, reset };
}
