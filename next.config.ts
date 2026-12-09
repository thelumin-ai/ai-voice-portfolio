import type { NextConfig } from "next";
import path from "path";

const supabaseHost = (() => {
  try {
    const raw = process.env.NEXT_PUBLIC_SUPABASE_URL;
    return raw ? new URL(raw).hostname : null;
  } catch {
    return null;
  }
})();

const remotePatterns: NonNullable<NextConfig["images"]>["remotePatterns"] = [
  { protocol: "https", hostname: "**.supabase.co" },
  { protocol: "https", hostname: "images.unsplash.com" },
  { protocol: "https", hostname: "cdn.simpleicons.org" },
  { protocol: "https", hostname: "avatars.githubusercontent.com" },
  { protocol: "https", hostname: "lh3.googleusercontent.com" },
];

if (supabaseHost && !supabaseHost.endsWith(".supabase.co")) {
  remotePatterns.push({ protocol: "https", hostname: supabaseHost });
}

if (process.env.NODE_ENV !== "production") {
  remotePatterns.push({ protocol: "http", hostname: "localhost" });
}

const supabaseConnectOrigins = [
  "https://*.supabase.co",
  "wss://*.supabase.co",
  ...(supabaseHost && !supabaseHost.endsWith(".supabase.co")
    ? [`https://${supabaseHost}`, `wss://${supabaseHost}`]
    : []),
].join(" ");

const publicCsp = [
  "default-src 'self'",
  // Daily.co (Vapi WebRTC) runs with `avoidEval: true` via `<script>` tags + Krisp WASM/AudioWorklet
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob: https://*.daily.co https://*.dailywebrtc.com https://*.dailywebrtc.net https://challenges.cloudflare.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https: wss: blob: data:",
  "worker-src 'self' blob: https://*.daily.co",
  "child-src 'self' blob: https:",
  "frame-src 'self' https:",
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  "upgrade-insecure-requests",
].join("; ");

const adminCsp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https:",
  "font-src 'self' data:",
  `connect-src 'self' ${supabaseConnectOrigins}`,
  "worker-src 'self' blob:",
  "frame-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  "upgrade-insecure-requests",
].join("; ");

const nextConfig: NextConfig = {
  turbopack: {
    root: path.resolve(__dirname),
  },
  experimental: {
    optimizePackageImports: [
      "lucide-react",
      "@radix-ui/react-dialog",
    ],
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns,
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-DNS-Prefetch-Control", value: "on" },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "Permissions-Policy",
            value: 'camera=(), geolocation=(), microphone=(self "https://agent.retellai.com" "https://elevenlabs.io" "https://vapi.ai" "https://app.vapi.ai")',
          },
          {
            key: "Content-Security-Policy",
            value: publicCsp,
          },
        ],
      },
      {
        // Allow custom third-party voice iframe embeds to request mic on interactive demo routes
        source: "/playground",
        headers: [
          {
            key: "Permissions-Policy",
            value: "camera=(), geolocation=(), microphone=*",
          },
        ],
      },
      {
        source: "/portfolio",
        headers: [
          {
            key: "Permissions-Policy",
            value: "camera=(), geolocation=(), microphone=*",
          },
        ],
      },
      {
        source: "/portfolio/:path*",
        headers: [
          {
            key: "Permissions-Policy",
            value: "camera=(), geolocation=(), microphone=*",
          },
        ],
      },
      {
        source: "/use-cases/:path*",
        headers: [
          {
            key: "Permissions-Policy",
            value: "camera=(), geolocation=(), microphone=*",
          },
        ],
      },
      {
        source: "/admin/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Permissions-Policy",
            value: "camera=(), geolocation=(), microphone=()",
          },
          { key: "Content-Security-Policy", value: adminCsp },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },
};

export default nextConfig;
