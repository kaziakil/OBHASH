import type { NextConfig } from "next";
import { knownSources } from "./lib/jobs/open.ts"; // with .ts, so that scripts/soc2-evidence.mjs can load this file

const isDev = process.env.NODE_ENV === "development";

// 'unsafe-inline' stays for scripts because pages are prerendered: a nonce would make every page dynamic.
const csp = [
  "default-src 'self'",
  // wasm: pdf.js decoders, and the optional webcam check in tests. unsafe-eval and the analytics debug script are for `next dev` only.
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${isDev ? " 'unsafe-eval' https://va.vercel-scripts.com" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  // Google profile photos. The team photos on /docs come through our own server (images below).
  "img-src 'self' data: blob: https://*.googleusercontent.com",
  "font-src 'self' data:",
  `connect-src 'self'${isDev ? " ws:" : ""}`,
  "media-src 'self' blob:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Camera and microphone are used by the mock interviews, and the camera by the optional webcam check in tests.
  { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=(), payment=(), usb=()" },
];

const jobSources = knownSources(process.env.JOB_SOURCE).join(",");
// A shared result holds a real person's scores: no copy in a cache or a search engine, and its secret link goes nowhere.
const sharedResultHeaders = [
  { key: "Cache-Control", value: "private, no-store" },
  { key: "X-Robots-Tag", value: "noindex" },
  { key: "Referrer-Policy", value: "no-referrer" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The team photos on /docs. Our server fetches them, so Supabase never sees the visitor.
  images: { remotePatterns: [{ protocol: "https", hostname: "tsqgdkytytvunvyguinh.supabase.co", port: "", pathname: "/storage/v1/object/public/avatars/**", search: "" }] },
  // The approved job sources, for the server and the browser. Empty keeps job matches off (lib/jobs/open.ts).
  env: { ACTIVE_JOB_SOURCE: jobSources },
  // While they are off, /jobs answers with a real 404. The learner layout streams, so notFound() in the page is too late for the status.
  // The destination is an address that does not exist: Vercel serves "/404" itself as a normal page, with status 200.
  async rewrites() {
    return { beforeFiles: jobSources ? [] : [{ source: "/jobs", destination: "/jobs/closed" }], afterFiles: [], fallback: [] };
  },
  async headers() {
    // Later entries win when both set the same header.
    return [{ source: "/:path*", headers: securityHeaders }, { source: "/verify/:id", headers: sharedResultHeaders }];
  },
  async redirects() {
    return [{ source: "/verify/nadia-jda-1", destination: "/verify/example", permanent: false }]; // the old sample link
  },
  experimental: {
    agentFeedback: true,
  },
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
