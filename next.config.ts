import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["ffmpeg-static", "@ffprobe-installer/ffprobe"],
  outputFileTracingIncludes: {
    "/api/video-reverse": [
      "./node_modules/ffmpeg-static/ffmpeg*",
      "./node_modules/@ffprobe-installer/*/ffprobe*",
      "./node_modules/.pnpm/ffmpeg-static@*/node_modules/ffmpeg-static/ffmpeg*",
      "./node_modules/.pnpm/@ffprobe-installer+*@*/node_modules/@ffprobe-installer/*/ffprobe*",
    ],
  },
  async headers() {
    return [
      {
        source: "/api/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
    ];
  },
};

export default nextConfig;
