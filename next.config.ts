import type { NextConfig } from "next";

// CSP violation sink (app/api/csp-report/route.ts). It counts violated
// directive names only - never URLs or query strings - so enforcing the
// report-only policy later can be based on real counts. Production uses
// the canonical absolute origin; local dev reports to the local route.
const cspReportEndpoint =
  process.env.NODE_ENV === "production"
    ? "https://intcp.online/api/csp-report"
    : "/api/csp-report";

const nextConfig: NextConfig = {
  // No remote image patterns on purpose: the site serves only
  // same-origin/vendored imagery, so Next's image optimizer has no
  // external hosts to fetch (the old Clerk avatar patterns were unused
  // scaffold from before Better Auth replaced Clerk).


  // Vercel Hobby Tier compatible settings
  // Serverless functions are auto-configured by Vercel — no custom runtime config needed
  // Default function timeout on Hobby is 10s, max bundle size 250KB compressed
  poweredByHeader: false,
  // D1 staged releases: the VM build sets NEXT_DEPLOYMENT_ID to the full
  // commit SHA (see deploy/vm-release.sh), so each release's client assets
  // carry ?dpl=<sha> and stale tabs can be told apart from the active build.
  // Unset in local dev/CI previews, which keeps today's behavior there.
  deploymentId: process.env.NEXT_DEPLOYMENT_ID || undefined,
  // Canonical home is / only: /home redirects there (no duplicate page).
  // Profile lives at /@username: the rewrite serves the existing
  // /profile page (with its server session gate) at that URL while the
  // browser keeps showing /@username. app/profile/page.tsx reads
  // routeUsername and redirects /profile itself (and any other user's
  // handle) to the signed-in user's own /@username.
  async redirects() {
    return [
      {
        source: "/home",
        destination: "/",
        permanent: false,
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/@:routeUsername",
        destination: "/profile?routeUsername=:routeUsername",
      },
    ];
  },
  reactStrictMode: true,
  experimental: {
    // Enables forbidden() (app/forbidden.tsx) so signed-in non-admins
    // hitting /admin get a true HTTP 403 instead of a 200 explanation page.
    authInterrupts: true,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains",
          },
          // Report-only while we collect violations; nothing is blocked
          // yet. Origins reflect the real site: same-origin scripts and
          // workers (Manim, the /java-wasm playground engine), Next's
          // inline bootstrap, and Google Fonts. Violations are reported
          // (report-to below) to a sink that counts directive names only.
          // Tighten from those counts, then enforce, once a clean
          // monitoring window has passed.
          {
            key: "Content-Security-Policy-Report-Only",
            value:
              "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https:; connect-src 'self'; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'; report-to csp-endpoint",
          },
          {
            key: "Reporting-Endpoints",
            value: `csp-endpoint="${cspReportEndpoint}"`,
          },
        ],
      },
    ];
  },
};

export default nextConfig;
