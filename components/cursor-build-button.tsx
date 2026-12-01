"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "@/contexts/AuthContext";

type BuildStatus = "building" | "packaging" | "ready" | "failed";

type BuildUpdate = { kind: "text"; text: string } | {
  kind: "activity";
  id: string;
  text: string;
  done: boolean;
};

function formatElapsed(ms: number) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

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
  if (!response.ok) throw new Error(data.error ?? "Project builds are unavailable. Try again shortly.");
  return data as T;
}

type BuildButtonProps = {
  prompt: string;
  experiment?: { secondary: boolean; onIntent: () => void };
  progressTarget?: HTMLDivElement | null;
  children?: (action: ReactNode) => ReactNode;
};

export function CursorBuildButton(props: BuildButtonProps) {
  const { user } = useAuth();
  return <BuildAction key={JSON.stringify([user?.id, props.prompt])} {...props} userId={user?.id} />;
}

function BuildAction({ prompt, userId, experiment, progressTarget, children }: BuildButtonProps & { userId?: string }) {
  const { session, isLoading, signInWithGitHub } = useAuth();
  const token = session?.access_token;
  const [storageKey, setStorageKey] = useState<string>();
  const [id, setId] = useState<string>();
  const [status, setStatus] = useState<BuildStatus>();
  const [updates, setUpdates] = useState<BuildUpdate[]>([]);
  const [startedAt, setStartedAt] = useState<number>();
  const [clock, setClock] = useState(0);
  const [lastUpdate, setLastUpdate] = useState<number>();
  const [lastPlanning, setLastPlanning] = useState<number>();
  const [connection, setConnection] = useState<"connecting" | "live" | "reconnecting" | "closed">("connecting");
  const transcriptRef = useRef<HTMLDivElement>(null);
  const followTranscript = useRef(true);
  const streamCursor = useRef<{ id: string; lastEventId: string }>({ id: "", lastEventId: "" });

  useEffect(() => {
    const log = transcriptRef.current;
    if (log && followTranscript.current) {
      log.scrollTop = log.scrollHeight;
    }
  }, [updates]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [check, setCheck] = useState(0);
  const showBuild = Boolean(status || (busy && token));

  useEffect(() => {
    if (showBuild) progressTarget?.scrollIntoView({ block: "nearest" });
  }, [showBuild, progressTarget]);

  const pending = status === "building" || status === "packaging";
  useEffect(() => {
    if (!pending && !(busy && token && !status)) return;
    const timer = window.setInterval(() => setClock(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [pending, busy, token, status]);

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
          setClock(Date.now());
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
        const result = await buildRequest<{ status: BuildStatus; startedAt?: number }>(
          path,
          accessToken,
          { signal: controller.signal },
        );
        if (controller.signal.aborted) return;
        setError("");
        setStatus(result.status);
        if (result.startedAt) setStartedAt(result.startedAt);
        if (result.status === "building" || (result.status === "packaging" && ++packagingChecks < 6)) {
          timer = window.setTimeout(poll, 5000);
        } else if (result.status === "packaging") {
          setError("The build finished without a ZIP. Check again or start a new build.");
        } else if (result.status === "failed") {
          setError("The build failed. Try a new build.");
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
    if (!id || !token) return;
    const controller = new AbortController();
    const path = `/api/build-project?id=${encodeURIComponent(id)}&stream=1`;
    const accessToken = token;
    if (streamCursor.current.id !== id) streamCursor.current = { id, lastEventId: "" };
    const cursor = streamCursor.current;
    let timer: number | undefined;
    let retryDelay = 1000;
    let finished = false;
    let needsParagraph = false;
    const activityLabels = new Map<string, string>();

    async function watch() {
      try {
        const response = await fetch(path, {
          headers: { Authorization: `Bearer ${accessToken}`, ...(cursor.lastEventId ? { "Last-Event-ID": cursor.lastEventId } : {}) },
          signal: controller.signal,
        });
        if ([204, 401, 404].includes(response.status)) {
          finished = true;
          setConnection("closed");
          return;
        }
        if (!response.ok || !response.body) return;
        setConnection("live");

        const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
        let buffer = "";
        try {
          while (!finished) {
            const { value, done } = await reader.read();
            if (done || controller.signal.aborted) break;
            buffer += value;
            while (true) {
              const separator = /\r?\n\r?\n/.exec(buffer);
              if (!separator) break;
              const event = buffer.slice(0, separator.index).split(/\r?\n/);
              buffer = buffer.slice(separator.index + separator[0].length);
              const eventId = event.find((line) => line.startsWith("id:"))?.slice(3).trim();
              if (eventId) cursor.lastEventId = eventId;
              retryDelay = 1000;
              const type = event.find((line) => line.startsWith("event:"))?.slice(6).trim();
              if (type === "done") {
                finished = true;
                setCheck((value) => value + 1);
                break;
              }
              if (type === "planning") {
                setLastPlanning(Date.now());
                continue;
              }
              if (type !== "assistant" && type !== "tool_call" && type !== "result") continue;
              const data = event.filter((line) => line.startsWith("data:")).map((line) => line.slice(5).trimStart()).join("\n");
              try {
                const message = JSON.parse(data);
                if (type === "assistant" && typeof message.text === "string") {
                  setLastPlanning(undefined);
                  const delta = message.text;
                  const newParagraph = needsParagraph;
                  needsParagraph = false;
                  setLastUpdate(Date.now());
                  setUpdates((previous) => {
                    const last = previous.at(-1);
                    if (last?.kind === "text" && !newParagraph) {
                      return [...previous.slice(0, -1), { kind: "text", text: (last.text + delta).slice(-8000) }];
                    }
                    return [...previous, { kind: "text" as const, text: delta.slice(-8000) }].slice(-100);
                  });
                } else if (type === "result") {
                  if (typeof message.text === "string" && message.text.trim()) {
                    const text = message.text.trim().slice(-8000);
                    setUpdates((previous) => {
                      const last = previous.filter((item) => item.kind === "text").at(-1);
                      return last?.text.trim().endsWith(text)
                        ? previous
                        : [...previous, { kind: "text" as const, text }].slice(-100);
                    });
                  }
                  finished = true;
                  setCheck((value) => value + 1);
                  break;
                } else if (type === "tool_call" && typeof message.callId === "string") {
                  const label = typeof message.label === "string" ? message.label : undefined;
                  const previousLabel = activityLabels.get(message.callId);
                  const text = label ?? previousLabel;
                  if (!text) continue;
                  setLastPlanning(undefined);
                  activityLabels.set(message.callId, text);
                  const done = message.status === "completed";
                  const callId = message.callId;
                  needsParagraph = true;
                  setLastUpdate(Date.now());
                  setUpdates((previous) => {
                    const index = previous.findIndex((item) => item.kind === "activity" && item.id === callId);
                    const update: BuildUpdate = { kind: "activity", id: callId, text, done };
                    if (index === -1) return [...previous, update].slice(-100);
                    return previous.map((item, itemIndex) => itemIndex === index ? update : item);
                  });
                }
              } catch {
                // Unknown or malformed events should not interrupt the stream.
              }
            }
          }
        } finally {
          await reader.cancel().catch(() => {});
          reader.releaseLock();
        }
      } catch {
        // The cloud build continues if the browser loses its stream.
      } finally {
        if (!finished && !controller.signal.aborted) {
          setConnection("reconnecting");
          timer = window.setTimeout(watch, retryDelay);
          retryDelay = Math.min(retryDelay * 2, 10_000);
        }
      }
    }

    void watch();
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [id, token]);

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
        followTranscript.current = true;
        const now = Date.now();
        setStartedAt(now);
        setClock(now);
        setUpdates([]);
        setLastUpdate(undefined);
        setLastPlanning(undefined);
        setConnection("connecting");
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
      setError(err instanceof Error ? err.message : "Couldn't start the build.");
    } finally {
      setBusy(false);
    }
  }

  const label = busy ? (status === "ready" ? "Preparing download…" : token ? "Starting build…" : "Opening sign-in…")
    : !token ? (experiment ? "Build this (sign in)" : "Sign in to build")
    : status === "ready" ? "Download ZIP"
    : pending ? (status === "packaging" ? "Preparing ZIP…" : "Building…")
    : status === "failed" || id ? "Build again" : experiment ? "Build this" : "Build";

  const action = (
    <div className="flex flex-wrap items-center gap-2">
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
        disabled={isLoading || busy || (!!userId && storageKey === undefined) || status === "building" || (status === "packaging" && !error)}
        onClick={() => void onClick()}
      >
        {label}
      </button>
    </div>
  );

  if (!showBuild) {
    const controls = <>{action}{error && <p role="alert" className="text-xs text-red-700">{error}</p>}</>;
    return children ? children(controls) : controls;
  }

  const statusText = status === "ready" ? "Your project is ready"
    : status === "failed" ? "Build failed"
    : status === "packaging" ? "Preparing the project ZIP…"
    : status === "building" ? "Building your project" : "Starting build…";

  const planning = lastPlanning !== undefined && clock - lastPlanning < 8000;
  const quietSeconds = lastUpdate ? Math.max(0, Math.floor((clock - lastUpdate) / 1000)) : 0;
  const panel = (
    <section aria-label="Project build" className="mt-4 min-w-0 border-t border-zinc-900/20 pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="flex items-center gap-2 text-sm font-semibold text-zinc-800">
          {(pending || (!status && busy)) && (
            <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-[#d31611] motion-safe:animate-pulse" />
          )}
          {statusText}
        </p>
        {(!pending || error) && status && action}
        {pending && !error && startedAt && (
          <span aria-label="Build elapsed time" className="text-xs tabular-nums text-zinc-600">
            {formatElapsed(clock - startedAt)}
          </span>
        )}
      </div>
      {updates.length > 0 && (
        <div
          ref={transcriptRef}
          aria-label="Build activity"
          role="region"
          tabIndex={0}
          onScroll={(event) => {
            const log = event.currentTarget;
            followTranscript.current = log.scrollHeight - log.clientHeight - log.scrollTop < 48;
          }}
          className="mt-3 max-h-64 overflow-auto rounded-lg border border-zinc-900/20 bg-[#FFFCF5] px-3 py-2"
        >
          <ol className="divide-y divide-zinc-900/10">
            {updates.map((update, index) => update.kind === "text" ? (
              <li key={`text-${index}`} className="whitespace-pre-wrap break-words py-2 text-sm leading-relaxed text-zinc-800">
                {update.text.replace(/\/opt\/cursor\/artifacts\//gi, "").replace(/\bCursor\b/gi, "the builder")}
              </li>
            ) : (
              <li key={update.id} className="flex items-start gap-2 py-2 text-xs leading-relaxed text-zinc-700">
                <span aria-hidden="true" className="min-w-3 text-center">{update.done ? "✓" : "•"}</span>
                <span className="min-w-0 break-words">{update.text}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
      {status === "building" && !error && (connection === "reconnecting" || !lastUpdate || planning || quietSeconds >= 12) && (
        <p className="mt-2 text-xs leading-relaxed text-zinc-600">
          {connection === "reconnecting" ? "Build still active. Reconnecting to live updates…"
            : planning ? (lastUpdate ? "Working through the next step…" : "Planning the first changes…")
            : !lastUpdate ? "Waiting for the first update…"
            : `Still building · Last update ${quietSeconds}s ago`}
        </p>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </section>
  );

  return progressTarget ? createPortal(panel, progressTarget) : panel;
}
