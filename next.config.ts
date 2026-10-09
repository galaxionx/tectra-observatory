import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: [
    "three",
    "@react-three/fiber",
    "@react-three/drei",
    "@deck.gl/core",
    "@deck.gl/react",
    "@deck.gl/layers",
  ],
  reactStrictMode: true,
  turbopack: {},
};

export default nextConfig;