import { openInstagramVideo, readReelShortcode, videoErrorResponse, videoNoStore } from "@/lib/instagram-video";
import { reverseVideo, videoReverseConfig } from "@/lib/video-reverse";

export const runtime = "nodejs";
export const maxDuration = 240;

export async function POST(request: Request) {
  try {
    const shortcode = await readReelShortcode(request);
    const config = videoReverseConfig();
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(230_000)]);
    const video = await openInstagramVideo(shortcode, signal);
    return Response.json(await reverseVideo(video, config, signal), { headers: videoNoStore });
  } catch (error) {
    return videoErrorResponse(error, "The server could not reverse this video. Try again shortly.");
  }
}
