import fs from "node:fs";
import path from "node:path";
import { createClient } from "@libsql/client";
import { env } from "../config/env.js";

export const isLocalDatabase = env.TURSO_DATABASE_URL.startsWith("file:");

if (isLocalDatabase) {
  const file = env.TURSO_DATABASE_URL.slice("file:".length);
  fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
}

export const client = createClient({
  url: env.TURSO_DATABASE_URL,
  authToken: env.TURSO_AUTH_TOKEN,
});
