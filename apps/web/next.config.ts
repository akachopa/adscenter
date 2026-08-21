import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@adscenter/shared"],
  output: "standalone",
};

export default nextConfig;
