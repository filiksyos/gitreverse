import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/navbar";
import { LaunchVideoDownload } from "@/components/launch-video-download";

export const metadata: Metadata = {
  title: "Make a post",
  description: "Download the original GitReverse launch clip and use it in your post.",
};

export default function MakePostPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#FFFDF8] text-zinc-900">
      <Navbar />
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 pb-16 pt-10 sm:px-6">
        <Link href="/community" className="w-fit text-sm font-semibold underline underline-offset-4">Back to Community</Link>
        <h1 className="text-4xl font-extrabold leading-tight tracking-tighter sm:text-5xl">Make a post</h1>
        <ol className="space-y-6">
          <li className="space-y-3">
            <h2 className="text-xl font-bold">1. Download this video</h2>
            <LaunchVideoDownload />
            <video aria-label="Original GitReverse launch clip" controls playsInline preload="none"
              poster="/community/gitreverse-launch.webp" width={1152} height={720}
              className="aspect-[8/5] w-full rounded-lg border border-zinc-900 bg-zinc-900">
              <source src="/community/gitreverse-launch.mp4" type="video/mp4" />
            </video>
          </li>
          <li className="space-y-1">
            <h2 className="text-xl font-bold">2. Make it yours</h2>
            <p className="text-zinc-700">Use the video as a background, add text over it, or remix it for your post.</p>
          </li>
          <li>
            <h2 className="text-xl font-bold">3. Post it. Go viral.</h2>
          </li>
        </ol>
      </main>
    </div>
  );
}
