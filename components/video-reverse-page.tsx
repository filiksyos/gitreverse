import Link from "next/link";
import { VideoReverse } from "@/components/video-reverse";

export function VideoReversePage({ initialUrl }: { initialUrl?: string }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#fffdf8] text-zinc-900">
      <nav className="sticky top-0 z-50 border-b-[3px] border-zinc-900 bg-[#fffdf8]">
        <div className="mx-auto flex h-16 max-w-4xl items-center px-3 sm:px-6">
          <Link href="/" aria-label="VidReverse home" className="text-lg font-bold tracking-tight transition-transform hover:-translate-y-0.5 sm:text-xl">
            <span>Vid</span><span className="text-[#d31611]">Reverse</span>
          </Link>
        </div>
      </nav>

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center gap-6 px-4 py-12 sm:px-6">
        <div className="flex w-full flex-col items-center text-center">
          <h1 className="text-5xl font-extrabold tracking-tighter sm:text-6xl lg:text-7xl">
            Reverse into<br />a prompt
          </h1>
          <p className="mt-4 max-w-xl text-lg text-zinc-600">
            Reverse engineer an Instagram video into an AI prompt.
          </p>
        </div>
        <VideoReverse key={initialUrl} initialUrl={initialUrl} />
      </main>

      <footer className="border-t border-zinc-200 py-6 text-center text-sm text-zinc-500">
        <p className="px-4 sm:px-6">
          Made by{" "}
          <a href="https://filiksyos.com" className="font-medium text-[#d31611] underline underline-offset-2">
            Filiksyos
          </a>
          <span className="mx-2 text-zinc-300" aria-hidden>·</span>
          <a href="https://discord.gg/eHN86K7rBj" className="font-medium text-[#d31611] underline underline-offset-2">
            Discord
          </a>
        </p>
      </footer>
    </div>
  );
}
