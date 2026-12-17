import path from "node:path";

// Load .env from apps/api first, then the repo root. Real environment
// variables always win, and a missing file is not an error.
for (const file of [".env", "../../.env"]) {
  try {
    process.loadEnvFile(path.resolve(__dirname, "../..", file));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
  }
}

const NODE_ENV = process.env.NODE_ENV ?? "development";
const TURSO_DATABASE_URL = process.env.TURSO_DATABASE_URL?.trim();

if (!TURSO_DATABASE_URL && NODE_ENV === "production") {
  throw new Error("TURSO_DATABASE_URL is required in production");
}

function corsOrigins(): string[] {
  const configured = (process.env.CORS_ORIGIN ?? "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean);
  if (configured.length) return configured;
  // A production deployment serves the web app and API from one origin.
  if (NODE_ENV === "production") return [];
  return ["http://localhost:3000", "http://127.0.0.1:3000"];
}

export const env = {
  PORT: Number(process.env.PORT ?? 4000),
  NODE_ENV,
  /** Other sites allowed to call the API from a browser. */
  CORS_ORIGINS: corsOrigins(),
  /** Falls back to a local database file until Turso credentials are set. */
  TURSO_DATABASE_URL:
    TURSO_DATABASE_URL || `file:${path.resolve(__dirname, "../../data/local.db")}`,
  TURSO_AUTH_TOKEN: process.env.TURSO_AUTH_TOKEN?.trim() || undefined,
};
