import { callQuickLlm, resolveLlmTarget } from "@/lib/quick-llm";
import { appendDesignSystemLink, stripDesignSystemLink } from "@/lib/website-prompt-utils";
import { buildWebsiteDesignSystemPrompt } from "@/lib/website-design-system-prompt";
import { WEBSITE_REVERSE_SYSTEM_PROMPT } from "@/lib/website-reverse-system-prompt";
import {
  evidenceStatusMessage,
  gatherWebsiteEvidence,
  type WebsiteEvidence,
} from "@/lib/website-scraper";
import {
  designApiPath,
  readWebsiteReverse,
  writeWebsiteReverse,
} from "@/lib/website-reverse-storage";

import { withWebsiteDeadline } from "@/lib/website-reverse-deadline";

export type WebsiteReverseResult =
  | {
      ok: true;
      prompt: string;
      designMd: string;
      designPath: string | null;
      fromCache: boolean;
    }
  | { ok: false; error: string; status: number };

function buildDesignUserMessage(opts: {
  targetUrl: string;
  evidence: WebsiteEvidence;
}): string {
  const lines: string[] = [
    `# Target website`,
    ``,
    `URL: ${opts.targetUrl}`,
    opts.evidence.title ? `Title: ${opts.evidence.title}` : "",
    ``,
    `Evidence source: ${opts.evidence.source}`,
    ``,
  ];

  if (opts.evidence.source === "firecrawl" && opts.evidence.branding) {
    lines.push(
      `## Firecrawl branding JSON`,
      ``,
      "```json",
      JSON.stringify(opts.evidence.branding, null, 2),
      "```",
      ``
    );
  }

  if (opts.evidence.source === "context-dev") {
    if (opts.evidence.styleguide) {
      lines.push(
        `## Context.dev styleguide JSON`,
        ``,
        "```json",
        JSON.stringify(opts.evidence.styleguide, null, 2),
        "```",
        ``
      );
    }
    if (opts.evidence.brand) {
      lines.push(
        `## Context.dev brand JSON`,
        ``,
        "```json",
        JSON.stringify(opts.evidence.brand, null, 2),
        "```",
        ``
      );
    }
  }

  if (opts.evidence.screenshotUrl) {
    lines.push(`## Screenshot URL`, ``, opts.evidence.screenshotUrl, ``);
  }

  lines.push(`## Page markdown`, ``, opts.evidence.markdown || "*(empty)*");

  return lines
    .filter((line, i, arr) => !(line === "" && arr[i - 1] === ""))
    .join("\n");
}

function buildReversePromptUserMessage(opts: {
  targetUrl: string;
  evidence: WebsiteEvidence;
  designMd: string;
}): string {
  const designSummary =
    opts.designMd.length > 2500
      ? `${opts.designMd.slice(0, 2500)}\n\n… (design.md truncated)`
      : opts.designMd;

  const tokenPayload =
    opts.evidence.source === "firecrawl"
      ? opts.evidence.branding
      : {
          styleguide: opts.evidence.styleguide,
          brand: opts.evidence.brand,
        };

  return [
    `# Target website`,
    ``,
    `URL: ${opts.targetUrl}`,
    opts.evidence.title ? `Title: ${opts.evidence.title}` : "",
    ``,
    `Evidence source: ${opts.evidence.source}`,
    ``,
    `## Design tokens JSON`,
    ``,
    "```json",
    JSON.stringify(tokenPayload, null, 2),
    "```",
    ``,
    opts.evidence.screenshotUrl
      ? `Screenshot URL: ${opts.evidence.screenshotUrl}\n`
      : "",
    `## Page markdown excerpt`,
    ``,
    opts.evidence.markdown.slice(0, 4000) || "*(empty)*",
    ``,
    `## Design system summary`,
    ``,
    designSummary,
  ]
    .filter((line, i, arr) => !(line === "" && arr[i - 1] === ""))
    .join("\n");
}

export async function ensureWebsiteReversed(opts: {
  slug: string;
  targetUrl: string;
  onStatus?: (message: string) => void;
  force?: boolean;
  signal?: AbortSignal;
}): Promise<WebsiteReverseResult> {
  const { slug, targetUrl, onStatus, force, signal } = opts;
  const requestStartedAt = Date.now();
  let cacheAvailable = true;
  async function stage<T>(
    name: string, timeoutMs: number,
    work: (signal: AbortSignal) => Promise<T>
  ): Promise<T> {
    const started = Date.now();
    console.log(`[reverse-website] stage=${name} started`);
    try {
      const value = await withWebsiteDeadline(signal, timeoutMs, work);
      console.log(`[reverse-website] stage=${name} completed elapsed=${Date.now() - started}ms`);
      return value;
    } catch (error) {
      console.log(`[reverse-website] stage=${name} failed elapsed=${Date.now() - started}ms`);
      throw error;
    }
  }

  if (!force) {
    let cached: Awaited<ReturnType<typeof readWebsiteReverse>> = null;
    try {
      cached = await stage("cache_read", 5_000, (stageSignal) => readWebsiteReverse(slug, stageSignal, true));
    } catch {
      signal?.throwIfAborted();
      cacheAvailable = false;
    }
    if (cached) {
      if (cached.meta.targetUrl !== targetUrl) {
        return { ok: false, error: "Website slug is already bound to a different URL.", status: 409 };
      }
      return {
        ok: true,
        prompt: appendDesignSystemLink(cached.meta.prompt, slug),
        designMd: cached.designMd,
        designPath: designApiPath(slug),
        fromCache: true,
      };
    }
  }

  const llm = resolveLlmTarget();
  if ("error" in llm) {
    console.log("[reverse-website] model configuration unavailable");
    return { ok: false, error: "Website generation is temporarily unavailable. Please try again later.", status: 503 };
  }

  onStatus?.("Visiting site");
  let evidence: WebsiteEvidence;
  try {
    evidence = await stage("crawl", 76_000, (stageSignal) => gatherWebsiteEvidence(targetUrl, stageSignal));
    onStatus?.(evidenceStatusMessage(evidence.source));
  } catch (error) {
    signal?.throwIfAborted();
    const msg = error instanceof Error ? error.message : "";
    const unsupported = /do not support this site|not support this site/i.test(msg);
    return { ok: false, error: unsupported
      ? "This website is not supported by our current scraping provider. Try a different website."
      : "We couldn’t retrieve enough information from this website. Please try again or choose a different site.", status: 502 };
  }

  onStatus?.("Understanding design");
  onStatus?.("Writing design.md");
  let designResult: Awaited<ReturnType<typeof callQuickLlm>>;
  try {
    designResult = await stage("design_model", 65_000, (stageSignal) => callQuickLlm(
      llm, buildWebsiteDesignSystemPrompt(), buildDesignUserMessage({ targetUrl, evidence }), 12_000, stageSignal
    ));
  } catch {
    signal?.throwIfAborted();
    return { ok: false, error: "Design generation timed out. Please try again.", status: 504 };
  }
  if (!designResult.ok) {
    console.log(`[reverse-website] stage=design_model status=${designResult.status}`);
    return { ok: false, error: "Design generation is temporarily unavailable. Please try again.", status: designResult.status };
  }

  onStatus?.("Reverse engineering prompt");
  let promptResult: Awaited<ReturnType<typeof callQuickLlm>>;
  try {
    promptResult = await stage("prompt_model", 45_000, (stageSignal) => callQuickLlm(
      llm, WEBSITE_REVERSE_SYSTEM_PROMPT,
      buildReversePromptUserMessage({ targetUrl, evidence, designMd: designResult.text }), 4096, stageSignal
    ));
  } catch {
    signal?.throwIfAborted();
    return { ok: false, error: "Prompt generation timed out. Please try again.", status: 504 };
  }
  if (!promptResult.ok) {
    console.log(`[reverse-website] stage=prompt_model status=${promptResult.status}`);
    return { ok: false, error: "Prompt generation is temporarily unavailable. Please try again.", status: promptResult.status };
  }

  const finalPrompt = appendDesignSystemLink(promptResult.text, slug);
  let cached = false;
  // A cache outage must not discard an otherwise successful paid generation.
  // Never publish an unconfirmed shared design URL: supply the full design inline instead.
  if (cacheAvailable) {
    onStatus?.("Saving result");
    try {
      await stage("cache_write", 5_000, (stageSignal) => writeWebsiteReverse({
        slug, targetUrl, designMd: designResult.text, prompt: finalPrompt, signal: stageSignal
      }));
      cached = true;
    } catch (error) {
      signal?.throwIfAborted();
      if (error instanceof Error && error.message === "Website slug is already bound to a different URL.") {
        return { ok: false, error: error.message, status: 409 };
      }
      if (force) return { ok: false, error: "Could not save the refreshed result. Please try again.", status: 503 };
    }
  }
  console.log(`[reverse-website] completed elapsed=${Date.now() - requestStartedAt}ms cache_saved=${cached}`);

  return {
    ok: true,
    prompt: cached ? finalPrompt : `${stripDesignSystemLink(promptResult.text)}\n\n## Design system\n\n${designResult.text}`,
    designMd: designResult.text,
    designPath: cached ? designApiPath(slug) : null,
    fromCache: false,
  };
}
