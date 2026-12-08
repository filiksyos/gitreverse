"use client";

import { useEffect, useId, useRef, type MouseEvent as ReactMouseEvent } from "react";
import { track } from "@vercel/analytics";

const CODE_RABBIT_PATH = "/api/coderabbit";
const SESSION_KEY = "gitreverse:coderabbit-arrival-modal:v1";
const ARRIVAL_DELAY_MS = 5_000;
const FOCUS_RETRY_MS = 250;

let handledInPage = false;

function sessionHandled(): boolean {
  if (handledInPage) return true;
  try {
    return sessionStorage.getItem(SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

function markSessionHandled() {
  handledInPage = true;
  try {
    sessionStorage.setItem(SESSION_KEY, "1");
  } catch {
    // The in-memory guard still covers navigation in the current document.
  }
}

function isEditing() {
  const active = document.activeElement;
  return active instanceof HTMLElement && (
    active.isContentEditable ||
    active.matches('input:not([type="button"]):not([type="submit"]), textarea, select')
  );
}

type Entry = "home" | "repo";

export function CodeRabbitArrivalModal({ entry }: { entry: Entry }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const finished = useRef(false);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const element = dialog.current;
    if (!element || typeof element.showModal !== "function" || sessionHandled()) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    const readyAt = performance.now() + ARRIVAL_DELAY_MS;

    const showWhenReady = () => {
      clearTimeout(timer);
      if (sessionHandled() || document.visibilityState !== "visible") return;
      const remaining = readyAt - performance.now();
      if (remaining > 0) {
        timer = setTimeout(showWhenReady, remaining);
      } else if (isEditing() || document.querySelector("dialog[open], [role='dialog'][aria-modal='true']")) {
        // Don't put an ad on top of another dialog or interrupt input.
        timer = setTimeout(showWhenReady, FOCUS_RETRY_MS);
      } else {
        element.showModal();
        markSessionHandled();
        track("CodeRabbit Modal Impression", { entry });
      }
    };

    const suppressAfterLink = (event: MouseEvent) => {
      if (event.type === "auxclick" && event.button !== 1) return;
      if (!(event.target instanceof Element)) return;
      const anchor = event.target.closest("a");
      if (anchor?.getAttribute("href") === CODE_RABBIT_PATH && !element.contains(anchor)) {
        markSessionHandled();
        clearTimeout(timer);
      }
    };

    showWhenReady();
    document.addEventListener("visibilitychange", showWhenReady);
    document.addEventListener("click", suppressAfterLink, true);
    document.addEventListener("auxclick", suppressAfterLink, true);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", showWhenReady);
      document.removeEventListener("click", suppressAfterLink, true);
      document.removeEventListener("auxclick", suppressAfterLink, true);
    };
  }, [entry]);

  function dismiss(method: "close_button" | "not_now" | "escape" | "backdrop") {
    if (!dialog.current?.open || finished.current) return;
    finished.current = true;
    dialog.current.close();
    track("CodeRabbit Modal Close", { entry, method });
  }

  function clickPartner(event: ReactMouseEvent<HTMLAnchorElement>) {
    if (event.type === "auxclick" && event.button !== 1) return;
    if (!dialog.current?.open || finished.current) return;
    finished.current = true;
    dialog.current.close();
    track("CodeRabbit Modal Click", { entry, placement: "arrival-modal" });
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
        <h2 id={titleId} className="text-2xl font-extrabold tracking-tight">Building from a GitReverse prompt?</h2>
        <p id={descriptionId} className="mt-2 text-sm leading-6 text-zinc-700">
          Use CodeRabbit to review the code you build before you merge it.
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
