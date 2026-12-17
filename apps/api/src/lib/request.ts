import type { Context } from "hono";
import type { z } from "zod";
import { HttpError } from "./errors.js";

/** Reads and validates a JSON body, or throws a 400. */
export async function parseBody<S extends z.ZodTypeAny>(c: Context, schema: S): Promise<z.output<S>> {
  // Read the text first so that only bad JSON is reported as such; a body-limit
  // error raised while reading must keep its own status.
  const text = await c.req.text();
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new HttpError("VALIDATION_FAILED", "Request body must be valid JSON");
  }

  const parsed = schema.safeParse(json);
  if (parsed.success) return parsed.data;

  const details: Record<string, string[]> = {};
  for (const issue of parsed.error.issues) {
    const field = issue.path.join(".") || "body";
    (details[field] ??= []).push(issue.message);
  }
  const message = Object.entries(details)
    .map(([field, problems]) => `${field}: ${problems.join(", ")}`)
    .join("; ");
  throw new HttpError("VALIDATION_FAILED", message, { details });
}
