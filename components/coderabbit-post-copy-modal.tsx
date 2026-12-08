"use client";

import { useEffect, useId, useRef, type MouseEvent as ReactMouseEvent } from "react";
import { track } from "@vercel/analytics";

import { PROMPT_COPY_SUCCEEDED, type PromptCopyMode } from "@/lib/copy-prompt-to-clipboard";

const CODE_RABBIT_PATH = "/api/coderabbit";
const SESSION_KEY = "gitreverse:coderabbit-post-copy-modal:v1";
const DELAY_MS = 1_000;
const EXPIRY_MS = 15_000;
let handledInPage = false;

function sessionHandled() {
  if (handledInPage) return true;
  try { return sessionStorage.getItem(SESSION_KEY) === "1"; } catch { return false; }
}

function markSessionHandled() {
  handledInPage = true;
  try { sessionStorage.setItem(SESSION_KEY, "1"); } catch { /* storage is optional */ }
}

function report(event: "Impression" | "Click" | "Close", mode: PromptCopyMode, method?: string) {
  track(`CodeRabbit Modal ${event}`, {
    mode,
    placement: "post-copy-modal",
    ...(method ? { method } : {}),
  });
}

export function CodeRabbitPostCopyModal() {
  const dialog = useRef<HTMLDialogElement>(null);
  const activeMode = useRef<PromptCopyMode | null>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const element = dialog.current;
    if (!element || typeof element.showModal !== "function" || sessionHandled()) return;
    let pending: { mode: PromptCopyMode; url: string; at: number } | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const cancelPending = () => {
      clearTimeout(timer);
      pending = undefined;
    };

    const showWhenReady = () => {
      clearTimeout(timer);
      if (!pending) return;
      const elapsed = performance.now() - pending.at;
      if (sessionHandled() || pending.url !== location.href || elapsed >= EXPIRY_MS) {
        cancelPending();
        return;
      }
      if (document.visibilityState !== "visible") return;
      if (elapsed < DELAY_MS) {
        timer = setTimeout(showWhenReady, DELAY_MS - elapsed);
        return;
      }
      const active = document.activeElement;
      if (
        (active instanceof HTMLElement && (active.isContentEditable ||
          active.matches('input:not([type="button"]):not([type="submit"]), textarea, select'))) ||
        document.querySelector("dialog[open], [role='dialog'][aria-modal='true']")
      ) {
        timer = setTimeout(showWhenReady, 250);
        return;
      }
      const { mode } = pending;
      cancelPending();
      try { element.showModal(); } catch { return; }
      activeMode.current = mode;
      markSessionHandled();
      report("Impression", mode);
    };

    const onCopy = (event: Event) => {
      const { mode } = (event as CustomEvent<{ mode: PromptCopyMode }>).detail ?? {};
      if ((mode !== "repo" && mode !== "website") || pending || sessionHandled()) return;
      pending = { mode, url: location.href, at: performance.now() };
      timer = setTimeout(showWhenReady, DELAY_MS);
    };

    const suppressAfterLink = (event: MouseEvent) => {
      if (event.defaultPrevented || (event.type === "auxclick" && event.button !== 1)) return;
      if (!(event.target instanceof Element)) return;
      const anchor = event.target.closest("a");
      if (anchor?.getAttribute("href") === CODE_RABBIT_PATH && !element.contains(anchor)) {
        markSessionHandled();
        cancelPending();
      }
    };

    document.addEventListener(PROMPT_COPY_SUCCEEDED, onCopy);
    document.addEventListener("visibilitychange", showWhenReady);
    document.addEventListener("click", suppressAfterLink, true);
    document.addEventListener("auxclick", suppressAfterLink, true);
    window.addEventListener("pagehide", cancelPending);
    return () => {
      cancelPending();
      document.removeEventListener(PROMPT_COPY_SUCCEEDED, onCopy);
      document.removeEventListener("visibilitychange", showWhenReady);
      document.removeEventListener("click", suppressAfterLink, true);
      document.removeEventListener("auxclick", suppressAfterLink, true);
      window.removeEventListener("pagehide", cancelPending);
    };
  }, []);

  function finish(outcome: "Click" | "Close", method?: string) {
    const mode = activeMode.current;
    if (!dialog.current?.open || mode === null) return;
    activeMode.current = null;
    dialog.current.close();
    report(outcome, mode, method);
  }

  function dismiss(method: "close_button" | "not_now" | "escape" | "backdrop") {
    finish("Close", method);
  }

  function clickPartner(event: ReactMouseEvent<HTMLAnchorElement>) {
    if (event.type === "auxclick" && event.button !== 1) return;
    finish("Click");
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      className="m-auto max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-md overflow-y-auto rounded-2xl border-[3px] border-zinc-900 bg-[#fffdf8] p-0 text-zinc-900 shadow-[6px_6px_0_0_#18181b] backdrop:bg-zinc-950/45"
      onCancel={(event) => { event.preventDefault(); dismiss("escape"); }}
      onClick={(event) => { if (event.target === event.currentTarget) dismiss("backdrop"); }}
    >
      <div className="p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-4">
          <p className="rounded-full border border-zinc-900/15 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-700">
            Sponsored · CodeRabbit
          </p>
          <button
            type="button"
            aria-label="Close CodeRabbit offer"
            className="grid size-11 shrink-0 place-items-center rounded-lg text-zinc-700 hover:bg-zinc-900/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
            onClick={() => dismiss("close_button")}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-5">
              <path d="m6 6 12 12M18 6 6 18" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <h2 id={titleId} className="text-2xl font-extrabold tracking-tight">Are you gonna build this?</h2>
        <p id={descriptionId} className="mt-2 text-sm leading-6 text-zinc-700">
          Use CodeRabbit to review your code before you merge.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <a
            href={CODE_RABBIT_PATH}
            target="_blank"
            rel="sponsored noopener noreferrer"
            onClick={clickPartner}
            onAuxClick={clickPartner}
            className="inline-flex min-h-11 items-center rounded-lg border-2 border-zinc-900 bg-[#ffdfd1] px-4 text-sm font-bold hover:bg-[#ffceba] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
          >
            Try CodeRabbit <span className="sr-only">(opens in a new tab)</span>
          </a>
          <button
            type="button"
            onClick={() => dismiss("not_now")}
            className="min-h-11 rounded-lg px-3 text-sm font-semibold text-zinc-700 hover:bg-zinc-900/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
          >
            Not now
          </button>
        </div>
      </div>
    </dialog>
  );
}
