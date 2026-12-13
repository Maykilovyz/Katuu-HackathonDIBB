import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Esconde o selo "N" do modo dev (cobre a barra de navegação no celular)
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
