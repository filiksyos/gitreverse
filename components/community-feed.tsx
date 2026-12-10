"use client";

import Link from "next/link";
import { track } from "@vercel/analytics";
import { useState } from "react";
import { communityPosts, embedSource, type CommunityPost } from "@/lib/community-posts";

const filters = ["All", "X", "Instagram", "YouTube", "LinkedIn", "TikTok", "Telegram", "GitHub"] as const;
const submitHref = "mailto:contact@gitmvp.com?subject=" + encodeURIComponent("GitReverse Community post submission") +
  "&body=" + encodeURIComponent("Public post URL:\n\nCreator name or handle:\n\nWhat did you make or share with GitReverse?\n");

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

  return (
    <iframe title={`${post.title} on ${post.platform}`} src={src}
      loading={featured ? "eager" : "lazy"}
      referrerPolicy={post.platform === "YouTube" ? "strict-origin-when-cross-origin" : "no-referrer"}
      allow={post.platform === "YouTube" ? "encrypted-media; picture-in-picture; fullscreen" : "fullscreen"}
      allowFullScreen
      className={`mx-auto block min-w-0 w-full rounded-lg border border-zinc-200 bg-zinc-50 ${kind === "youtube" ? "aspect-video" : (kind === "youtubeShort" || kind === "tiktok") ? "aspect-[9/16] max-w-[320px]" : (kind === "instagram" || kind === "instagramPost") ? "h-[560px] sm:h-[600px]" : "h-[480px]"}`}
    />
  );
}

function MakeAVideo() {
  return (
    <section aria-labelledby="community-make-video"
      className="grid min-w-0 items-center gap-5 rounded-xl border-[3px] border-zinc-900 bg-[#fff0cd] p-4 shadow-[4px_4px_0_#18181b] sm:p-5 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className="space-y-3">
        <h2 id="community-make-video" className="text-2xl font-extrabold tracking-tight">Make a video</h2>
        <p className="text-sm leading-relaxed text-zinc-700">Show what happens when you swap “hub” for “reverse” in a GitHub URL, or record what you built from the prompt. Here’s the original GitReverse launch clip for inspiration.</p>
        <a href={submitHref} onClick={() => track("Community Submit Post Clicked", { source: "make-video" })}
          className="inline-flex min-h-11 items-center rounded-lg border-[3px] border-zinc-900 bg-white px-3 py-2 text-sm font-bold shadow-[3px_3px_0_#18181b] hover:bg-[#ffc480]">
          Submit your video <span className="ml-1" aria-hidden="true">↗</span>
        </a>
      </div>
      <video aria-label="Original GitReverse launch clip" controls playsInline preload="none"
        className="aspect-[8/5] w-full rounded-lg border-2 border-zinc-900 bg-zinc-900"
        poster="/community/gitreverse-launch.webp" width={1152} height={720}>
        <source src="/community/gitreverse-launch.mp4" type="video/mp4" />
        <a href="/community/gitreverse-launch.mp4">Open the original GitReverse launch clip</a>
      </video>
    </section>
  );
}

export function CommunityFeed() {
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const spotlight = communityPosts.slice(0, 3);
  const shown = filter === "All"
    ? communityPosts.slice(3)
    : communityPosts.filter((post) => post.platform === filter);
  return (
    <>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <a href={submitHref} onClick={() => track("Community Submit Post Clicked", { source: "hero" })}
          className="rounded-lg border-[3px] border-zinc-900 bg-[#ffc480] px-4 py-2.5 font-bold shadow-[3px_3px_0_#18181b] hover:bg-[#ffb86a]">
          Submit your post <span aria-hidden="true">↗</span>
        </a>
        <Link href="/library" className="px-3 py-2.5 font-bold underline underline-offset-4">Back to the Prompt Library</Link>
      </div>
      <p className="text-center text-sm text-zinc-600">Send a public link by email. We’ll review it before featuring it.</p>
      <MakeAVideo />
      {filter === "All" && <section aria-labelledby="community-spotlight" className="space-y-4">
        <h2 id="community-spotlight" className="text-2xl font-extrabold tracking-tight">In the spotlight</h2>
        <div className="grid items-start gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {spotlight.map((post) => <PostCard key={post.id} post={post} featured />)}
        </div>
      </section>}
      <section aria-labelledby="community-more" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="community-more" className="text-2xl font-extrabold tracking-tight">From the community</h2>
          <div aria-label="Filter posts by platform" role="group" className="flex flex-wrap gap-2">
            {filters.map((value) => (
              <button key={value} type="button" aria-pressed={value === filter} onClick={() => setFilter(value)}
                className={`cursor-pointer rounded-full border-2 border-zinc-900 px-3 py-1.5 text-sm font-bold ${value === filter ? "bg-zinc-900 text-white" : "bg-white hover:bg-[#fff0cd]"}`}>{value} <span className="ml-1 opacity-75">{value === "All" ? communityPosts.length : communityPosts.filter((post) => post.platform === value).length}</span></button>
            ))}
          </div>
        </div>
        <p aria-live="polite" className="sr-only">{shown.length} posts</p>
        <div className="grid items-start gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((post) => <PostCard key={`list-${post.id}`} post={post} />)}
        </div>
      </section>
    </>
  );
}
