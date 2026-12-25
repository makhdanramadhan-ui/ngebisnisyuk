import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

/**
 * Content-Security-Policy.
 *
 * - script-src keeps 'unsafe-inline' because app/layout.tsx injects the theme/locale init scripts
 *   inline (no nonce: nonces force dynamic rendering, which conflicts with cacheComponents).
 *   'unsafe-eval' is only added in dev (React/Next dev tooling).
 * - 'wasm-unsafe-eval' lets @react-pdf/renderer compile its layout engine; it does not allow JS eval.
 * - Tiles: Leaflet loads https://{s}.tile.openstreetmap.org. Avatars come from Google accounts.
 * - Supabase is listed for any browser-side auth/realtime call.
 *
 * Ships as Report-Only by default so a missed origin shows up as a console warning instead of a
 * broken page. Set CSP_ENFORCE=true in Vercel once the console is clean.
 */
const enforceCsp = process.env.CSP_ENFORCE === "true";

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${isProd ? "" : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.tile.openstreetmap.org https://*.googleusercontent.com",
  "font-src 'self' data:",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  // Browsers ignore (and log an error for) this directive in a Report-Only policy.
  ...(isProd && enforceCsp ? ["upgrade-insecure-requests"] : []),
].join("; ");

const cspHeaderName = enforceCsp
  ? "Content-Security-Policy"
  : "Content-Security-Policy-Report-Only";

const securityHeaders = [
  { key: cspHeaderName, value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(self), payment=(), usb=()",
  },
];

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  outputFileTracingIncludes: {
    "/api/**": ["./data/**/*"],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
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
