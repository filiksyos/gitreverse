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
        <header className="mx-auto max-w-3xl text-center">
          <h1 className="text-4xl font-extrabold leading-[1.05] tracking-tighter sm:text-6xl">Share about gitreverse and go viral</h1>
        </header>
        <CommunityFeed />
      </main>
    </div>
  );
}
