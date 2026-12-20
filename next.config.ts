import type { NextConfig } from "next";

/*
 * Baseline security headers for every response.
 * A Content-Security-Policy is deliberately not set here yet: it needs
 * testing against the Cloudinary upload widget, GSAP and Vercel Analytics.
 */
const securityHeaders = [
  // Stop browsers from guessing a different content type.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Stop other sites from embedding these pages in a frame (clickjacking).
  { key: "X-Frame-Options", value: "DENY" },
  // Do not leak full URLs (order and checkout ids) to other sites.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Keep returning visitors on HTTPS. Ignored by browsers over plain HTTP.
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains",
  },
];

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
    ],
  },

  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
