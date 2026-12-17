import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@hms/shared-types"],
};

export default nextConfig;