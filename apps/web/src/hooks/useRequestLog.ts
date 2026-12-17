import { useCallback, useState } from "react";
import type { NewEvent, RequestEvent } from "./types";

/** Keeps the latest request outcome, and the message currently on screen. */
export function useRequestLog() {
  const [lastEvent, setLastEvent] = useState<RequestEvent | null>(null);
  const [notice, setNotice] = useState<RequestEvent | null>(null);

  const record = useCallback((actor: string, event: NewEvent) => {
    const full: RequestEvent = { ...event, actor, time: new Date().toLocaleTimeString() };
    setLastEvent(full);
    setNotice(full.notify || !full.ok ? full : null);
  }, []);

  const dismissNotice = useCallback(() => setNotice(null), []);

  /** Forgets both, so one persona's records are never shown to the next. */
  const reset = useCallback(() => {
    setLastEvent(null);
    setNotice(null);
  }, []);

  return { lastEvent, notice, record, dismissNotice, reset };
}
