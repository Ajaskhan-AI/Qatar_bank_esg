import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Send the root URL straight to the first screen of the demo.
  async redirects() {
    return [{ source: "/", destination: "/overview", permanent: false }];
  },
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
