import { openInstagramVideo, readReelShortcode, videoErrorResponse, videoNoStore } from "@/lib/instagram-video";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(request: Request) {
  try {
    const shortcode = await readReelShortcode(request);
    const video = await openInstagramVideo(shortcode, request.signal);
    const length = video.headers.get("content-length");
    return new Response(video.body, {
      headers: {
        ...videoNoStore,
        ...(length && !video.headers.has("content-encoding") ? { "Content-Length": length } : {}),
        "Content-Type": "video/mp4",
        "Content-Disposition": `attachment; filename="instagram-${shortcode}.mp4"`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return videoErrorResponse(error, "The Reel download failed. Try again shortly.");
  }
}
