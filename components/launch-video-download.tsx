"use client";

import { track } from "@vercel/analytics";
import { trackUmami } from "@/lib/umami";

export function LaunchVideoDownload() {
  return (
    <a href="/community/gitreverse-launch.mp4" download="gitreverse-launch.mp4"
      onClick={() => { track("Community Launch Video Download Clicked", { placement: "make-post" }); trackUmami({ name: "community_download" }); }}
      className="inline-flex min-h-11 items-center rounded-lg border-2 border-zinc-900 bg-[#fff0cd] px-4 py-2 text-sm font-bold shadow-[3px_3px_0_#18181b] hover:bg-[#ffc480]">
      Download video
    </a>
  );
}
