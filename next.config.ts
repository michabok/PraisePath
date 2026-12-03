import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  output: "standalone",
  reactCompiler: true,
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
