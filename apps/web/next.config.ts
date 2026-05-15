import type { NextConfig } from "next";

const config: NextConfig = {
  experimental: { typedRoutes: true },
  env: {
    NEXT_PUBLIC_SERVER_URL: process.env.NEXT_PUBLIC_SERVER_URL ?? "http://localhost:4000",
  },
};

export default config;
