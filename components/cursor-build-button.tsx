"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";

type BuildStatus = "building" | "packaging" | "ready" | "failed";

const buttonClass =
  "rounded border-[3px] border-zinc-900 bg-[#ffc480] px-3 py-1.5 text-xs font-medium text-zinc-900 shadow-[2px_2px_0_#18181b] hover:-translate-x-px hover:-translate-y-px disabled:cursor-wait disabled:opacity-60";

function rememberBuild(key: string, id: string) {
  try {
    window.localStorage.setItem(key, id);
  } catch {
    // Builds still work when browser storage is unavailable.
  }
}

async function buildRequest<T>(path: string, token: string, options?: RequestInit) {
  const response = await fetch(`/api/build-project${path}`, {
    ...options,
    headers: { ...options?.headers, Authorization: `Bearer ${token}` },
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? "Cursor is unavailable. Try again shortly.");
  return data as T;
}

type BuildButtonProps = {
  prompt: string;
  experiment?: { secondary: boolean; onIntent: () => void };
};

export function CursorBuildButton({ prompt, experiment }: BuildButtonProps) {
  const { user } = useAuth();
  return <BuildAction key={JSON.stringify([user?.id, prompt])} prompt={prompt} userId={user?.id} experiment={experiment} />;
}

function BuildAction({ prompt, userId, experiment }: BuildButtonProps & { userId?: string }) {
  const { session, isLoading, signInWithGitHub } = useAuth();
  const token = session?.access_token;
  const [storageKey, setStorageKey] = useState<string>();
  const [id, setId] = useState<string>();
  const [status, setStatus] = useState<BuildStatus>();
  const [progress, setProgress] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [check, setCheck] = useState(0);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    void (async () => {
      let key = "";
      let saved: string | null = null;
      try {
        const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(prompt));
        const hash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
        key = `gitreverse:cursor-build:${userId}:${hash}`;
        saved = window.localStorage.getItem(key);
      } catch {
        // A browser without storage or Web Crypto can still build.
      }
      if (active) {
        setStorageKey(key);
        if (saved) {
          setId(saved);
          setStatus("building");
        }
      }
    })();
    return () => { active = false; };
  }, [prompt, userId]);

  useEffect(() => {
    if (!id || !token) return;
    const controller = new AbortController();
    let timer: number | undefined;
    let packagingChecks = 0;

    const path = `?id=${encodeURIComponent(id)}`;
    const accessToken = token;

    async function poll() {
      try {
        const result = await buildRequest<{ status: BuildStatus; progress?: string }>(
          path,
          accessToken,
          { signal: controller.signal },
        );
        if (controller.signal.aborted) return;
        setError("");
        setStatus(result.status);
        if (result.progress) setProgress(result.progress);
        if (result.status === "building" || (result.status === "packaging" && ++packagingChecks < 6)) {
          timer = window.setTimeout(poll, 5000);
        } else if (result.status === "packaging") {
          setError("Cursor finished without a ZIP. Check again or start a new build.");
        } else if (result.status === "failed") {
          setError("The Cursor build failed. Try a new build.");
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : "Couldn't check build status.");
          timer = window.setTimeout(poll, 10000);
        }
      }
    }

    void poll();
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [id, token, check]);

  useEffect(() => {
    if (!id || !token || status !== "building") return;
    const controller = new AbortController();
    let timer: number | undefined;
    let lastEventId = "";
    async function watch() {
      try {
        const response = await fetch(`/api/build-project?id=${encodeURIComponent(id!)}&stream=1`, {
          headers: { Authorization: `Bearer ${token}`, ...(lastEventId ? { "Last-Event-ID": lastEventId } : {}) },
          signal: controller.signal,
        });
        if (!response.ok || !response.body) return;
        const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
        let buffer = "";
        let assistantText = "";
        try {
          for (;;) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += value;
            let boundary: number;
            while ((boundary = buffer.indexOf("\n\n")) !== -1) {
              const event = buffer.slice(0, boundary);
              buffer = buffer.slice(boundary + 2);
              lastEventId = event.split("\n").find((line) => line.startsWith("id:"))?.slice(3).trim() || lastEventId;
              const type = event.split("\n").find((line) => line.startsWith("event:"))?.slice(6).trim();
              const data = event.split("\n").filter((line) => line.startsWith("data:")).map((line) => line.slice(5).trim()).join("\n");
              try {
                const message = JSON.parse(data);
                if (type === "assistant" && typeof message.text === "string") {
                  assistantText += message.text;
                  setProgress(assistantText.slice(-1600));
                } else if (type === "tool_call" && typeof message.name === "string") {
                  assistantText = "";
                  setProgress(`Cursor is using ${message.name.replaceAll("_", " ")}…`);
                }
              } catch {
                // Keep reading after an empty or unknown event.
              }
            }
          }
        } finally {
          await reader.cancel().catch(() => {});
          reader.releaseLock();
        }
      } catch {
        // Status polling continues while the native activity stream reconnects.
      } finally {
        if (!controller.signal.aborted) timer = window.setTimeout(watch, 5000);
      }
    }
    void watch();
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [id, token, status]);

  async function onClick() {
    if (!id && !status) experiment?.onIntent();
    setError("");
    setBusy(true);
    try {
      if (!token) {
        await signInWithGitHub();
      } else if (id && status === "ready") {
        const result = await buildRequest<{ url: string }>(`?id=${encodeURIComponent(id)}&download=1`, token);
        const link = document.createElement("a");
        link.href = result.url;
        link.download = "gitreverse-project.zip";
        link.rel = "noreferrer";
        link.click();
      } else {
        setProgress("Starting Cursor…");
        const result = await buildRequest<{ id: string }>("", token, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt }),
        });
        if (storageKey) rememberBuild(storageKey, result.id);
        setId(result.id);
        setStatus("building");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't reach Cursor.");
    } finally {
      setBusy(false);
    }
  }

  const pending = status === "building" || status === "packaging";
  const label = busy ? (status === "ready" ? "Preparing download…" : token ? "Starting Cursor…" : "Opening sign-in…")
    : !token ? (experiment ? "Build this (sign in)" : "Sign in to build")
    : status === "ready" ? "Download ZIP"
    : pending ? (status === "packaging" ? "Preparing ZIP…" : "Building…")
    : status === "failed" || id ? "Build again" : experiment ? "Build this" : "Build";

  return (
    <div className="flex max-w-full flex-wrap items-center justify-end gap-2">
      {progress && <p role="status" aria-live="polite" className="max-h-40 w-full max-w-md overflow-auto whitespace-pre-wrap text-left text-xs leading-relaxed text-zinc-600">{progress}</p>}
      {error && <span role="alert" className="max-w-56 text-right text-xs text-red-700">{error}</span>}
      {error && pending && (
        <button type="button" className="text-xs underline" onClick={() => {
          setError("");
          setCheck((value) => value + 1);
        }}>
          Check status
        </button>
      )}
      <button
        type="button"
        className={experiment?.secondary
          ? "rounded border border-zinc-400 bg-white px-3 py-1.5 text-xs font-medium text-zinc-900 hover:bg-zinc-100 disabled:opacity-60"
          : buttonClass}
        disabled={isLoading || busy || (!!userId && storageKey === undefined) || (status === "building") || (status === "packaging" && !error)}
        aria-busy={busy || (status === "building") || (status === "packaging" && !error)}
        onClick={() => void onClick()}
      >
        {label}
      </button>
    </div>
  );
}
