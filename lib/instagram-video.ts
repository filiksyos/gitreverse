import { isInstagramMediaUrl, parseInstagramReel } from "./instagram-reel";

export const videoNoStore = { "Cache-Control": "no-store" };

export class VideoRequestError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export function videoErrorResponse(error: unknown, fallback: string) {
  const known = error instanceof VideoRequestError;
  if (!known) console.error("[instagram-video] Unexpected failure", error instanceof Error ? error.name : "unknown");
  return Response.json({ error: known ? error.message : fallback }, {
    status: known ? error.status : 502,
    headers: videoNoStore,
  });
}

export async function readReelShortcode(request: Request) {
  const input = await request.json().catch(() => null);
  const shortcode = typeof input?.url === "string" ? parseInstagramReel(input.url) : null;
  if (!shortcode) throw new VideoRequestError("Paste a public Instagram Reel or video link.", 400);
  return shortcode;
}

type InstagramPost = {
  type?: string;
  link?: unknown;
  video_versions?: { url?: unknown }[];
  carousel_items?: InstagramPost[];
};

function candidateUrls(post: InstagramPost | undefined) {
  const posts = post?.type === "carousel" && Array.isArray(post.carousel_items) ? post.carousel_items : [post];
  const urls = posts.flatMap((item) => {
    if (!item) return [];
    const versions = Array.isArray(item.video_versions) ? item.video_versions.map((version) => version?.url) : [];
    return ["reel", "video"].includes(item.type ?? "") ? [item.link, ...versions] : versions;
  });
  return [...new Set(urls.filter((url): url is string => typeof url === "string" && url.length > 0))];
}

async function fetchMedia(url: string, signal: AbortSignal): Promise<Response | null> {
  for (let redirects = 0; redirects <= 2; redirects++) {
    if (!isInstagramMediaUrl(url)) return null;
    const response = await fetch(url, {
      headers: { "Accept-Encoding": "identity" },
      cache: "no-store",
      redirect: "manual",
      signal,
    });
    const type = response.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
    if (response.status === 200 && response.body &&
      (type === "video/mp4" || (type === "application/octet-stream" && /\.mp4$/i.test(new URL(url).pathname)))) {
      return response;
    }
    const location = response.headers.get("location");
    await response.body?.cancel();
    if (!location || ![301, 302, 303, 307, 308].includes(response.status)) {
      console.warn("[instagram-video] CDN returned", response.status, type ?? "no content type");
      return null;
    }
    url = new URL(location, url).href;
  }
  return null;
}

export async function openInstagramVideo(shortcode: string, requestSignal: AbortSignal) {
  const key = process.env.SEARCHAPI_API_KEY?.trim();
  if (!key) throw new VideoRequestError("Instagram downloads need a SearchAPI key.", 503);

  const lookup = new URL("https://www.searchapi.io/api/v1/search");
  lookup.searchParams.set("engine", "instagram_post");
  lookup.searchParams.set("post_id", shortcode);

  let post: InstagramPost | undefined;
  try {
    const response = await fetch(lookup, {
      headers: { Authorization: `Bearer ${key}` },
      cache: "no-store",
      signal: AbortSignal.any([requestSignal, AbortSignal.timeout(18_000)]),
    });
    if (!response.ok) {
      console.warn("[instagram-video] SearchAPI returned", response.status);
      await response.body?.cancel();
      if (response.status === 404) throw new VideoRequestError("Instagram could not find a public video at this link.", 422);
      throw new VideoRequestError("The Instagram lookup service could not retrieve this Reel. Try again shortly.", 502);
    }
    ({ post } = await response.json());
  } catch (error) {
    if (error instanceof VideoRequestError) throw error;
    console.warn("[instagram-video] SearchAPI request failed", error instanceof Error ? error.name : "unknown");
    throw new VideoRequestError("The server could not reach the Instagram lookup service. Try again shortly.", 502);
  }

  const candidates = candidateUrls(post);
  if (!candidates.length) throw new VideoRequestError("Instagram did not return a video. Check that the post is public and contains a video.", 422);

  const cdnSignal = AbortSignal.any([requestSignal, AbortSignal.timeout(40_000)]);
  for (const url of candidates.filter(isInstagramMediaUrl).slice(0, 5)) {
    if (cdnSignal.aborted) break;
    try {
      // Keep the full transfer deadline on the response body, but give alternate URLs a chance if headers stall.
      const attempt = new AbortController();
      const timer = setTimeout(() => attempt.abort(), 8_000);
      try {
        const video = await fetchMedia(url, AbortSignal.any([attempt.signal, cdnSignal]));
        if (video) return video;
      } finally {
        clearTimeout(timer);
      }
    } catch (error) {
      console.warn("[instagram-video] CDN request failed", error instanceof Error ? error.name : "unknown");
    }
  }
  throw new VideoRequestError("Instagram's video server could not deliver this file. Try again or use another public video.", 502);
}
