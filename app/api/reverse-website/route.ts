import { NextRequest, NextResponse } from "next/server";
import { isValidWebsiteSlug, parseWebsiteInput, urlToSlug } from "@/lib/parse-website-input";
import {
  ensureWebsiteReversed,
  type WebsiteReverseResult,
} from "@/lib/website-reverse-engine";
import { readWebsiteReverse } from "@/lib/website-reverse-storage";
import { WEBSITE_REVERSE_TIMEOUT_MS, WEBSITE_REVERSE_TIMEOUT_MESSAGE, withWebsiteDeadline } from "@/lib/website-reverse-deadline";
import { websiteReverseStream } from "@/lib/website-reverse-stream";

export const runtime = "nodejs";
export const maxDuration = 300;

const inFlight = new Map<string, Promise<WebsiteReverseResult>>();

async function executeWebsiteReverse(opts: {
  slug: string;
  targetUrl: string;
  stream: boolean;
  force?: boolean;
  signal: AbortSignal;
}): Promise<NextResponse> {
  const { slug, targetUrl, stream, force, signal } = opts;

  if (!stream) {
    // Only share requests for the exact same target and refresh mode.
    const key = JSON.stringify([slug, targetUrl, !!force]);
    let promise = inFlight.get(key);
    if (!promise) {
      promise = withWebsiteDeadline(signal, WEBSITE_REVERSE_TIMEOUT_MS, (stageSignal) =>
        ensureWebsiteReversed({ slug, targetUrl, force, signal: stageSignal })
      ).finally(() => inFlight.delete(key));
      inFlight.set(key, promise);
    }
    const result = await promise;
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({
      prompt: result.prompt, designPath: result.designPath, fromCache: result.fromCache,
    });
  }

  const streamBody = websiteReverseStream((stageSignal, onStatus) =>
    ensureWebsiteReversed({ slug, targetUrl, force, signal: stageSignal, onStatus }),
    signal
  );
  return new NextResponse(streamBody, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}

export async function POST(request: NextRequest) {
  let body: {
    siteSlug?: string;
    targetUrl?: string;
    stream?: boolean;
    force?: boolean;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body) ||
      (body.siteSlug !== undefined && typeof body.siteSlug !== "string") ||
      (body.targetUrl !== undefined && typeof body.targetUrl !== "string")) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  // Refreshes overwrite shared generated content and require explicit admin access.
  if (body.force === true) {
    const secret = process.env.ADMIN_SECRET?.trim();
    if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized refresh." }, { status: 403 });
    }
  }

  const siteSlug = body.siteSlug?.trim().toLowerCase();
  if (!siteSlug || !isValidWebsiteSlug(siteSlug)) {
    return NextResponse.json(
      { error: "siteSlug is required and must be a valid slug." },
      { status: 400 }
    );
  }

  let targetUrl = body.targetUrl?.trim();
  if (!targetUrl) {
    try {
      const cached = await withWebsiteDeadline(request.signal, 5_000, (signal) => readWebsiteReverse(siteSlug, signal, true));
      if (cached?.meta.targetUrl) targetUrl = cached.meta.targetUrl;
    } catch {
      return NextResponse.json({ error: "Website cache is temporarily unavailable. Please supply the target URL or try again." }, { status: 503 });
    }
  }

  if (!targetUrl) {
    return NextResponse.json(
      { error: "targetUrl is required for the first run." },
      { status: 400 }
    );
  }

  const parsed = parseWebsiteInput(targetUrl);
  if (!parsed) {
    return NextResponse.json(
      {
        error:
          "Could not parse website URL. Use https://example.com or example.com.",
      },
      { status: 400 }
    );
  }

  if (urlToSlug(parsed.hostname) !== siteSlug) {
    return NextResponse.json({ error: "Website slug does not match URL." }, { status: 400 });
  }

  try {
    return await executeWebsiteReverse({
      slug: siteSlug,
      targetUrl: parsed.url,
      stream: body.stream === true,
      force: body.force === true,
      signal: request.signal,
    });
  } catch {
    console.log("[reverse-website] request failed or reached deadline");
    return NextResponse.json({ error: WEBSITE_REVERSE_TIMEOUT_MESSAGE }, { status: 504 });
  }
}
