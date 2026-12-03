import { openInstagramVideo, readReelShortcode, videoErrorResponse, videoNoStore, VideoRequestError } from "@/lib/instagram-video";
import { videoCache, visitorKey } from "@/lib/video-cache";
import { reverseVideo } from "@/lib/video-reverse";

export const runtime = "nodejs";
export const preferredRegion = "iad1";
export const maxDuration = 180;

export async function POST(request: Request) {
  let claim: { shortcode: string; lease: string } | undefined;
  try {
    const shortcode = await readReelShortcode(request);
    const cache = await videoCache(shortcode, { p_visitor: visitorKey(request) }).catch(() => {
      throw new VideoRequestError("VidReverse is temporarily unavailable. Try again shortly.", 503);
    });
    if (cache.state === "hit") {
      return Response.json({ prompt: cache.prompt }, { headers: { ...videoNoStore, "X-VidReverse-Cache": "HIT" } });
    }
    if (cache.state === "pending") {
      return Response.json({ status: "processing" }, { status: 202, headers: { ...videoNoStore, "Retry-After": "3" } });
    }
    if (cache.state === "limited") {
      throw new VideoRequestError("The daily limit for new prompts has been reached. Try again tomorrow.", 429);
    }
    if (cache.state === "monthly_limit") {
      throw new VideoRequestError("The free monthly allowance for new prompts has been used. Try again next month.", 429);
    }
    if (cache.state !== "claimed") throw new Error("Unexpected cache state");

    claim = { shortcode, lease: cache.lease };
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(165_000)]);
    const video = await openInstagramVideo(shortcode, signal);
    const prompt = await reverseVideo(video, signal);
    await videoCache(shortcode, { p_lease: cache.lease, p_prompt: prompt });
    claim = undefined;
    return Response.json({ prompt }, { headers: { ...videoNoStore, "X-VidReverse-Cache": "MISS" } });
  } catch (error) {
    if (claim) await videoCache(claim.shortcode, { p_lease: claim.lease }).catch(() => {});
    return videoErrorResponse(error, "VidReverse could not process this video. Try again shortly.");
  }
}
