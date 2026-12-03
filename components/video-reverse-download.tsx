"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { parseInstagramReel } from "@/lib/instagram-reel";

type SavedVideo = { objectUrl: string; filename: string; sourceUrl: string };
type VideoResult = {
  prompt: string;
  transcript: string;
  segments: { start: number; end: number; text: string }[];
  frames: { seconds: number; image: string }[];
};

async function postVideo(path: string, url: string, fallback: string) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(typeof data?.error === "string" ? data.error : fallback);
  }
  return response;
}

async function saveVideo(response: Response, filename: string, sourceUrl: string) {
  try {
    const blob = await response.blob();
    const length = response.headers.get("content-length");
    if (!blob.size || (length && Number(length) !== blob.size)) throw new Error("Incomplete transfer");
    return { objectUrl: URL.createObjectURL(blob), filename, sourceUrl };
  } catch {
    throw new Error("The video transfer was interrupted. Try downloading again.");
  }
}

export function VideoReverseDownload() {
  const [url, setUrl] = useState("");
  const [phase, setPhase] = useState<"downloading" | "analyzing" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<SavedVideo | null>(null);
  const [result, setResult] = useState<VideoResult | null>(null);
  const [copyStatus, setCopyStatus] = useState("");

  useEffect(() => {
    return () => {
      if (saved) URL.revokeObjectURL(saved.objectUrl);
    };
  }, [saved]);

  async function generatePrompt(sourceUrl: string) {
    setPhase("analyzing");
    setError(null);
    try {
      const response = await postVideo("/api/video-reverse", sourceUrl, "Prompt generation failed. Try again.");
      setResult(await response.json());
    } catch (error) {
      setError(error instanceof Error ? error.message : "Prompt generation failed. Try again.");
    } finally {
      setPhase(null);
    }
  }

  async function download(event: React.FormEvent) {
    event.preventDefault();
    if (phase) return;
    const sourceUrl = url.trim();
    const shortcode = parseInstagramReel(sourceUrl);
    if (!shortcode) {
      setError("Paste a public Instagram Reel or video link.");
      return;
    }
    setError(null);
    setSaved(null);
    setResult(null);
    setCopyStatus("");
    setPhase("downloading");
    try {
      const response = await postVideo("/api/video-download", sourceUrl, "The video could not be downloaded. Try again.");
      const video = await saveVideo(response, `instagram-${shortcode}.mp4`, sourceUrl);
      setSaved(video);
      const anchor = document.createElement("a");
      anchor.href = video.objectUrl;
      anchor.download = video.filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      await generatePrompt(sourceUrl);
    } catch (error) {
      setError(error instanceof Error ? error.message : "The video could not be downloaded. Try again.");
      setPhase(null);
    }
  }

  async function copyPrompt(prompt: string) {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopyStatus("Prompt copied.");
    } catch {
      setCopyStatus("Select the prompt text to copy it.");
    }
  }

  return (
    <section className="w-full max-w-2xl rounded-xl border-[3px] border-zinc-900 bg-[#fff4da] p-6 shadow-[8px_8px_0_0_#18181b]">
      <form onSubmit={download}>
        <label htmlFor="reel-url" className="mb-3 block font-bold">Instagram Reel or video link</label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input id="reel-url" type="url" required autoComplete="off" disabled={!!phase} value={url} onChange={(event) => {
            setUrl(event.target.value);
            setError(null);
          }} placeholder="https://www.instagram.com/reel/…" className="min-w-0 flex-1 rounded border-[3px] border-zinc-900 bg-white px-4 py-3 text-base" />
          <button type="submit" disabled={!!phase} className="rounded border-[3px] border-zinc-900 bg-[#d31611] px-5 py-3 font-bold text-white disabled:opacity-60">
            Download &amp; reverse
          </button>
        </div>
      </form>

      <div className="mt-3 text-sm">
        {saved && <a className="font-bold underline" href={saved.objectUrl} download={saved.filename}>Save MP4</a>}
        <p role="status" className="text-zinc-700">
          {phase === "downloading" && "Downloading your video…"}
          {phase === "analyzing" && "Extracting frames, transcribing audio, and writing your prompt…"}
          {result && "Your video prompt is ready."}
        </p>
        {error && <p role="alert" className="mt-2 text-red-700">{error}</p>}
        {saved && !result && !phase && (
          <button type="button" className="mt-2 font-bold underline" onClick={() => void generatePrompt(saved.sourceUrl)}>
            Retry prompt generation
          </button>
        )}
      </div>

      {result && (
        <div className="mt-6 space-y-5 border-t-2 border-zinc-900 pt-5">
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold">Video recreation prompt</h2>
              <button type="button" className="rounded border-2 border-zinc-900 bg-white px-3 py-1 text-sm font-bold" onClick={() => void copyPrompt(result.prompt)}>
                Copy prompt
              </button>
              {copyStatus && <p role="status" className="w-full text-sm">{copyStatus}</p>}
            </div>
            <pre className="whitespace-pre-wrap break-words rounded border-2 border-zinc-900 bg-white p-4 font-sans text-sm">{result.prompt}</pre>
          </div>
          <details>
            <summary className="cursor-pointer font-bold">Transcript</summary>
            {result.segments.length > 0 ? (
              <ol className="mt-2 space-y-1 text-sm">
                {result.segments.map(({ start, end, text }, index) => (
                  <li key={index}>
                    <span className="font-mono tabular-nums">{start.toFixed(1)}s–{end.toFixed(1)}s</span>{" "}{text}
                  </li>
                ))}
              </ol>
            ) : <p className="mt-2 whitespace-pre-wrap text-sm">{result.transcript || "No speech detected."}</p>}
          </details>
          <details>
            <summary className="cursor-pointer font-bold">Reference frames ({result.frames.length})</summary>
            <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {result.frames.map(({ seconds, image }) => (
                <figure key={seconds}>
                  <Image src={image} alt={`Video frame at ${seconds.toFixed(1)} seconds`} width={640} height={640} unoptimized className="h-24 w-full rounded bg-zinc-900 object-contain" />
                  <figcaption className="mt-1 text-sm tabular-nums">{seconds.toFixed(1)}s</figcaption>
                </figure>
              ))}
            </div>
          </details>
        </div>
      )}
    </section>
  );
}
