import type { Hono } from "hono";
import { createApp } from "./create-app.js";
import type { AppEnv } from "./middleware/types.js";

/** Vercel entry point (see vercel.json). Local development starts from index.ts. */
const app: Hono<AppEnv> = createApp();

export default app;
