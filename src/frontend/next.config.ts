import type { NextConfig } from "next";

const config: NextConfig = {
  async rewrites() {
    const configured = process.env.ANTREE_STAFF_API_ORIGIN;
    if (!configured) return [];

    const upstream = new URL(configured);
    if (!["http:", "https:"].includes(upstream.protocol) || upstream.username ||
        upstream.password || upstream.pathname !== "/" || upstream.search || upstream.hash) {
      throw new Error("ANTREE_STAFF_API_ORIGIN must be an HTTP(S) origin.");
    }

    return [{
      source: "/api/staff/:operation(antiforgery|sign-in|me|sign-out)",
      destination: `${upstream.origin}/api/staff/:operation`,
    }];
  },
};

export default config;
