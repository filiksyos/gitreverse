import { realpathSync } from "node:fs";
import { relative, sep } from "node:path";
import ffmpegPath from "ffmpeg-static";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["ffmpeg-static"],
  outputFileTracingIncludes: ffmpegPath ? {
    "/api/video-reverse": [relative(process.cwd(), realpathSync(ffmpegPath)).split(sep).join("/")],
  } : {},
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
