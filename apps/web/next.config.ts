import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@hms/shared-types"],
  env: {
    // Empty means "same origin", which is how Vercel serves the API (see vercel.json).
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL ?? (process.env.VERCEL ? "" : "http://localhost:4000"),
  },
};

export default nextConfig;