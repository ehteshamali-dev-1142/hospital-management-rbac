import { serve } from "@hono/node-server";
import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { isLocalDatabase } from "./db/client.js";
import { migrate } from "./db/schema.js";
import { seedIfEmpty } from "./db/seed.js";

async function main() {
  await migrate();
  await seedIfEmpty();
  serve({ fetch: createApp().fetch, port: env.PORT }, (info) => {
    console.log(`HMS API running at http://localhost:${info.port}`);
    console.log(isLocalDatabase ? "Database: local file (set TURSO_DATABASE_URL to use Turso)" : "Database: Turso");
  });
}

main().catch((err) => {
  console.error("Failed to start the HMS API:", err);
  process.exit(1);
});
