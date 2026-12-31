import type { NextConfig } from "next";

/* Sample ads show on previews and local dev only. Anything that is not
   clearly a preview (production, or an unknown host) gets none. */
const sampleAds = process.env.VERCEL_ENV === "preview" ||
  (!process.env.VERCEL && process.env.NODE_ENV === "development");
if (process.env.VERCEL) console.log(`Sample ads: ${sampleAds ? "on" : "off"} (${process.env.VERCEL_ENV ?? "unknown"})`);

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  env: {
    NEXT_PUBLIC_SAMPLE_ADS: sampleAds ? "1" : "",
    NEXT_PUBLIC_COUNT_ADS: process.env.VERCEL_ENV === "production" ? "1" : "",
  },
};

export default nextConfig;
