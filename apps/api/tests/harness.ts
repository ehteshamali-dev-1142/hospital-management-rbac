import fs from "node:fs";
import os from "node:os";
import path from "node:path";

/**
 * Runs the real app in-process against a throwaway database. No server is
 * needed, and a developer's .env can never point the tests at real data:
 * variables set here take precedence over env files.
 */
export async function startTestApi() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hms-test-"));
  process.env.NODE_ENV = "test";
  process.env.TURSO_DATABASE_URL = `file:${path.join(dir, "test.db")}`;
  process.env.TURSO_AUTH_TOKEN = "";
  process.env.CORS_ORIGIN = "http://localhost:3000";

  const { createApp } = await import("../src/create-app.js");
  const { client } = await import("../src/db/client.js");
  const { migrate } = await import("../src/db/schema.js");
  const { seedIfEmpty } = await import("../src/db/seed.js");
  await migrate();
  await seedIfEmpty();
  const app = createApp();

  /** Call from an `after` hook. */
  function stop() {
    client.close();
    try {
      fs.rmSync(dir, { recursive: true, force: true });
    } catch {
      // Windows can keep the file locked briefly; the OS clears its temp folder.
    }
  }

  /** A string body is sent as is, so malformed JSON can be tested. */
  async function call(method: string, url: string, userId?: string, body?: unknown) {
    const res = await app.request(url, {
      method,
      headers: { "Content-Type": "application/json", ...(userId ? { "x-demo-user-id": userId } : {}) },
      body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
    });
    // Responses differ per route; each test asserts on the fields it needs.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return { status: res.status, headers: res.headers, body: (await res.json().catch(() => ({}))) as any };
  }

  return { app, call, client, migrate, stop };
}
