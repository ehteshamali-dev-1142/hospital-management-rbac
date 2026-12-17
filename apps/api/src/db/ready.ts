import { migrate } from "./schema.js";
import { seedIfEmpty } from "./seed.js";

let ready: Promise<void> | undefined;

/**
 * Creates and seeds the schema once per process. A serverless instance has no
 * startup step, so its first request does this; a failure is retried next time.
 */
export function ensureDatabase(): Promise<void> {
  ready ??= migrate()
    .then(seedIfEmpty)
    .catch((err) => {
      ready = undefined;
      throw err;
    });
  return ready;
}
