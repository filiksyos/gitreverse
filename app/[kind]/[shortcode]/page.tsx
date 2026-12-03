import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { VideoReversePage } from "@/components/video-reverse-page";
import { parseInstagramVideoPath } from "@/lib/instagram-reel";

export const metadata: Metadata = {
  robots: { index: false, follow: true },
};

export default async function InstagramVideoPage({
  params,
}: {
  params: Promise<{ kind: string; shortcode: string }>;
}) {
  const { kind, shortcode } = await params;
  const video = parseInstagramVideoPath(`/${kind}/${shortcode}`);
  if (!video) notFound();

  return <VideoReversePage initialUrl={`https://www.instagram.com/${video.kind}/${video.shortcode}/`} />;
}
