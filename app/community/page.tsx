import type { Metadata } from "next";
import { Navbar } from "@/components/navbar";
import { CommunityFeed } from "@/components/community-feed";

const description = "See what creators and developers are sharing about GitReverse, from repo-to-prompt demos to projects built with it.";

export const metadata: Metadata = {
  title: "Community",
  description,
  alternates: { canonical: "https://gitreverse.com/community" },
  openGraph: { title: "GitReverse Community", description, url: "https://gitreverse.com/community", type: "website" },
};

export default function CommunityPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#FFFDF8] text-zinc-900">
      <Navbar />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 pb-16 pt-12 sm:px-6">
        <header className="mx-auto max-w-3xl space-y-4 text-center">
          <p className="mx-auto w-fit rounded-md border-2 border-zinc-900 bg-[#d31611] px-3 py-1 text-sm font-bold text-white shadow-[3px_3px_0_#18181b]">GitReverse Community</p>
          <h1 className="text-4xl font-extrabold leading-[1.05] tracking-tighter sm:text-6xl">See what people made with GitReverse</h1>
          <p className="mx-auto max-w-xl text-base text-zinc-700 sm:text-lg">The original launch, creator demos, and projects from developers who took GitReverse for a spin.</p>
        </header>
        <CommunityFeed />
      </main>
    </div>
  );
}
