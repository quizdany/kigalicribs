import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Type errors fail the build. Lint runs separately (`npm run lint`): the older pages still carry
  // `any` debt that should not block a deploy.
  eslint: { ignoreDuringBuilds: true },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // Pages removed in the launch cleanup keep working for old links and bookmarks.
  async redirects() {
    return [
      { source: "/owners/start", destination: "/properties/new", permanent: true },
      { source: "/marketing", destination: "/owners/properties", permanent: true },
      { source: "/demo/:path*", destination: "/", permanent: true },
      { source: "/test-contact-unlock", destination: "/", permanent: true },
    ];
  },
};

export default nextConfig;
