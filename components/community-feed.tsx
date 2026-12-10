"use client";

import { track } from "@vercel/analytics";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { communityPosts, embedSource, type CommunityPost } from "@/lib/community-posts";

const filters = ["All", "X", "Instagram", "YouTube", "LinkedIn", "TikTok", "Telegram", "GitHub"] as const;
function InstagramEmbed({ src, title, reel, featured }: { src: string; title: string; reel: boolean; featured: boolean }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState<number>();

  useEffect(() => {
    const resize = (event: MessageEvent) => {
      if (
        (event.origin !== "https://www.instagram.com" && event.origin !== "https://instagram.com") ||
        event.source !== frame.current?.contentWindow ||
        typeof event.data !== "string" || event.data.length > 4096
      ) return;
      try {
        const message = JSON.parse(event.data);
        const reported = message?.details?.height;
        if (message?.type === "MEASURE" && typeof reported === "number" && Number.isFinite(reported) && reported >= 64 && reported <= 4096) {
          setHeight(Math.ceil(reported) + 2);
        }
      } catch {
        // Ignore messages other than Instagram’s embed measurements.
      }
    };
    window.addEventListener("message", resize);
    return () => window.removeEventListener("message", resize);
  }, []);

  return (
    <div className="mx-auto w-full min-w-0 max-w-[480px] [container-type:inline-size]">
      <iframe ref={frame} title={title} src={src}
        loading={featured ? "eager" : "lazy"} referrerPolicy="no-referrer"
        scrolling="no" allowFullScreen
        style={height ? { height } : undefined}
        className={`block w-full rounded-lg border border-zinc-200 bg-zinc-50 ${reel ? "h-[calc(177.78cqw+132px)]" : "h-[calc(125cqw+132px)]"}`}
      />
    </div>
  );
}

function PostCard({ post, featured = false }: { post: CommunityPost; featured?: boolean }) {
  const src = post.embed && embedSource(post.embed);
  const kind = post.embed?.kind;

  if (!src) {
    return (
      <a href={post.url} target="_blank" rel="noopener noreferrer"
        onClick={() => track("Community Original Opened", { post: post.id, platform: post.platform })}
        className="block min-w-0 break-words rounded-lg border border-zinc-200 bg-white px-4 py-3 text-sm font-semibold underline underline-offset-4">
        {post.title} <span aria-hidden="true">↗</span>
      </a>
    );
  }

  if (kind === "instagram" || kind === "instagramPost") {
    return <InstagramEmbed key={src} src={src} title={`${post.title} on ${post.platform}`} reel={kind === "instagram"} featured={featured} />;
  }

  return (
    <iframe title={`${post.title} on ${post.platform}`} src={src}
      loading={featured ? "eager" : "lazy"}
      referrerPolicy={post.platform === "YouTube" ? "strict-origin-when-cross-origin" : "no-referrer"}
      allow={post.platform === "YouTube" ? "encrypted-media; picture-in-picture; fullscreen" : "fullscreen"}
      allowFullScreen
      className={`mx-auto block min-w-0 w-full rounded-lg border border-zinc-200 bg-zinc-50 ${kind === "youtube" ? "aspect-video" : (kind === "youtubeShort" || kind === "tiktok") ? "aspect-[9/16] max-w-[320px]" : "h-[480px]"}`}
    />
  );
}


export function CommunityFeed() {
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const gridRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid || typeof ResizeObserver === "undefined") return;

    // Four-pixel tracks let each card take up only the space it needs.
    // Include the regular 20px gutter in the span, not between tracks.
    const sizeCard = (card: HTMLElement) => {
      const height = card.getBoundingClientRect().height;
      card.style.setProperty("--community-post-span", `span ${Math.ceil((height + 20) / 4)}`);
    };

    const observer = new ResizeObserver((entries) => {
      entries.forEach(({ target }) => sizeCard(target as HTMLElement));
    });
    Array.from(grid.children).forEach((element) => {
      const card = element as HTMLElement;
      sizeCard(card);
      observer.observe(card);
    });
    grid.dataset.masonry = "true";
    return () => observer.disconnect();
  }, [filter]);
  const shown = filter === "All"
    ? communityPosts
    : communityPosts.filter((post) => post.platform === filter);
  return (
    <>
      <section aria-label="Community posts" className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <div aria-label="Filter posts by platform" role="group" className="flex flex-wrap gap-2">
            {filters.map((value) => (
              <button key={value} type="button" aria-pressed={value === filter} onClick={() => setFilter(value)}
                className={`cursor-pointer rounded-full border-2 border-zinc-900 px-3 py-1.5 text-sm font-bold ${value === filter ? "bg-zinc-900 text-white" : "bg-white hover:bg-[#fff0cd]"}`}>{value} <span className="ml-1 opacity-75">{value === "All" ? communityPosts.length : communityPosts.filter((post) => post.platform === value).length}</span></button>
            ))}
          </div>
        </div>
        <p aria-live="polite" className="sr-only">{shown.length} posts</p>
        <div ref={gridRef} className="grid items-start gap-5 sm:grid-cols-2 sm:data-[masonry=true]:auto-rows-[4px] sm:data-[masonry=true]:gap-y-0 lg:grid-cols-3">
          {shown.map((post, index) => (
            <div key={post.id} className="min-w-0 sm:[grid-row-end:var(--community-post-span,auto)]">
              <PostCard post={post} featured={index < 3} />
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
