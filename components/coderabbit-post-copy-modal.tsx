"use client";

import { useEffect, useId, useRef, type MouseEvent as ReactMouseEvent } from "react";
import { track } from "@vercel/analytics";
import { optedOut, trackModalExperimentStep, trackUmami } from "@/lib/umami";
import { enrollModalTab, isModalExperimentActive, type ModalArm } from "@/lib/coderabbit-modal-experiment";

import { PROMPT_COPY_SUCCEEDED, type PromptCopyMode } from "@/lib/copy-prompt-to-clipboard";

const CODE_RABBIT_PATH = "/api/coderabbit";
const SESSION_KEY = "gitreverse:coderabbit-prompt-modal:v2";
const PROMPT_DELAY_MS = 5_000;
type Trigger = "prompt_timer" | "post_copy";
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

function report(event: "Impression" | "Click" | "Close", mode: PromptCopyMode, trigger: Trigger, method?: string) {
  track(`CodeRabbit Modal ${event}`, {
    mode,
    placement: "prompt-modal",
    trigger,
    ...(method ? { method } : {}),
  });
}

export function CodeRabbitPostCopyModal({ mode }: { mode: PromptCopyMode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const activeTrigger = useRef<Trigger | null>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const element = dialog.current;
    if (!element || typeof element.showModal !== "function" || sessionHandled()) return;
    const url = location.href;
    const initialFocus = document.activeElement;
    let lastEditAt = -Infinity;
    const recordEdit = () => { lastEditAt = performance.now(); };
    let arm: ModalArm = "timer_or_copy";
    let initialized = false;
    let trigger: Trigger = "prompt_timer";
    let dueAt = Infinity;
    let expiresAt = Infinity;
    let pending = true;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const cancelPending = () => {
      clearTimeout(timer);
      pending = false;
    };

    const showWhenReady = () => {
      clearTimeout(timer);
      if (!pending || !initialized) return;
      const now = performance.now();
      if (sessionHandled() || url !== location.href || now >= expiresAt) {
        cancelPending();
        return;
      }
      if (dueAt === Infinity) return; // Control waits for successful copy.
      if (now < dueAt) {
        timer = setTimeout(showWhenReady, dueAt - now);
        return;
      }
      if (document.visibilityState !== "visible") return;
      const active = document.activeElement;
      if (
        (active instanceof HTMLElement && (active !== initialFocus || now - lastEditAt < 1_000) &&
          (active.isContentEditable ||
          active.matches('input:not([type="button"]):not([type="submit"]), textarea, select'))) ||
        document.querySelector("dialog[open], [role='dialog'][aria-modal='true']")
      ) {
        timer = setTimeout(showWhenReady, 250);
        return;
      }
      cancelPending();
      try { element.showModal(); } catch { return; }
      activeTrigger.current = trigger;
      markSessionHandled();
      report("Impression", mode, trigger);
      trackModalExperimentStep("modal_impression");
    };

    const initializeWhenVisible = () => {
      if (initialized || !pending || document.visibilityState !== "visible" ||
          url !== location.href || sessionHandled()) return;
      initialized = true;
      if (isModalExperimentActive() && !optedOut()) {
        try {
          arm = enrollModalTab(window.sessionStorage, mode)?.arm ?? arm;
          trackModalExperimentStep("eligible_result");
        } catch { /* unavailable storage retains the current modal policy */ }
      }
      if (arm === "timer_or_copy") {
        const now = performance.now();
        dueAt = now + PROMPT_DELAY_MS;
        expiresAt = now + EXPIRY_MS;
      }
    };

    const onVisibility = () => {
      initializeWhenVisible();
      showWhenReady();
    };

    const onCopy = (event: Event) => {
      const copiedMode = (event as CustomEvent<{ mode: PromptCopyMode }>).detail?.mode;
      if (!pending || copiedMode !== mode || sessionHandled()) return;
      initializeWhenVisible();
      if (!initialized) return;
      trigger = "post_copy";
      dueAt = performance.now();
      if (arm === "copy_only") expiresAt = dueAt + EXPIRY_MS;
      showWhenReady();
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
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("input", recordEdit);
    document.addEventListener("click", suppressAfterLink, true);
    document.addEventListener("auxclick", suppressAfterLink, true);
    window.addEventListener("pagehide", cancelPending);
    onVisibility();
    return () => {
      cancelPending();
      document.removeEventListener(PROMPT_COPY_SUCCEEDED, onCopy);
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("input", recordEdit);
      document.removeEventListener("click", suppressAfterLink, true);
      document.removeEventListener("auxclick", suppressAfterLink, true);
      window.removeEventListener("pagehide", cancelPending);
    };
  }, [mode]);

  function finish(outcome: "Click" | "Close", method?: string) {
    const trigger = activeTrigger.current;
    if (!dialog.current?.open || trigger === null) return;
    activeTrigger.current = null;
    dialog.current.close();
    report(outcome, mode, trigger, method);
    if (outcome === "Click") trackUmami({ name: "sponsor_click", sponsor: "coderabbit", placement: "prompt-modal", trigger });
  }

  function dismiss(method: "close_button" | "escape" | "backdrop") {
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
          <div className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://www.coderabbit.ai/images/CR_mark_orange.svg"
              alt=""
              width={32}
              height={32}
              className="size-8 shrink-0"
            />
            <span className="text-sm font-bold">CodeRabbit</span>
          </div>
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
          Make sure to use CodeRabbit to <strong className="font-bold text-[#b91c1c]">review</strong> your code.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <a
            href={CODE_RABBIT_PATH}
            target="_blank"
            rel="sponsored noopener noreferrer"
            onClick={clickPartner}
            onAuxClick={clickPartner}
            className="inline-flex min-h-11 items-center rounded-lg border-2 border-zinc-900 bg-[#FF570A] px-4 text-sm font-bold hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
          >
            Try Free <span className="sr-only">(opens in a new tab)</span>
          </a>
        </div>
      </div>
    </dialog>
  );
}
