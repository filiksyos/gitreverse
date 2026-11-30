"use client";

import { useEffect, useRef, useState } from "react";
import { track } from "@vercel/analytics";
import { CursorBuildButton } from "@/components/cursor-build-button";
import { copyPromptToClipboard } from "@/lib/copy-prompt-to-clipboard";
import {
  choosePromptActionArm,
  PROMPT_ACTION_END,
  PROMPT_ACTION_KEY,
  PROMPT_ACTION_START,
  promptActionActive,
  type PromptActionArm,
} from "@/lib/prompt-action-experiment";

const EXPERIMENT = "copy-build-v1";
const PRIMARY = "rounded border-[3px] border-zinc-900 bg-[#ffc480] px-3 py-1.5 text-xs font-medium text-zinc-900 shadow-[2px_2px_0_#18181b] hover:-translate-x-px hover:-translate-y-px";
const SECONDARY = "rounded border border-zinc-400 bg-white px-3 py-1.5 text-xs font-medium text-zinc-900 hover:bg-zinc-100";

export function RepoPromptActions({ prompt }: { prompt: string }) {
  const [arm, setArm] = useState<PromptActionArm | null>(null);
  const [copyStatus, setCopyStatus] = useState<"ready" | "copied" | "failed">("ready");
  const group = useRef<HTMLDivElement>(null);
  const exposed = useRef(false);
  const copyTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (Date.now() >= PROMPT_ACTION_END) return;
    const start = window.setTimeout(() => {
      if (!promptActionActive(Date.now())) return;
      try {
        const bucket = choosePromptActionArm(localStorage.getItem(PROMPT_ACTION_KEY), Math.random());
        localStorage.setItem(PROMPT_ACTION_KEY, bucket);
        setArm(bucket);
      } catch {
        // A browser unable to keep a sticky assignment stays on the existing UI.
      }
    }, Math.max(0, PROMPT_ACTION_START - Date.now()));

    const finish = window.setTimeout(() => setArm(null), PROMPT_ACTION_END - Date.now());
    return () => {
      window.clearTimeout(start);
      window.clearTimeout(finish);
      window.clearTimeout(copyTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!arm || !group.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting) ||
          exposed.current || !promptActionActive(Date.now())) return;
      exposed.current = true;
      track("Prompt Action Viewed", { experiment: EXPERIMENT, arm, mode: "repo" });
      observer.disconnect();
    });
    observer.observe(group.current);
    return () => observer.disconnect();
  }, [arm]);

  function recordClick(action: PromptActionArm) {
    if (!arm || !promptActionActive(Date.now())) return;
    if (!exposed.current) {
      exposed.current = true;
      track("Prompt Action Viewed", { experiment: EXPERIMENT, arm, mode: "repo" });
    }
    track("Prompt Action Clicked", {
      experiment: EXPERIMENT,
      arm,
      action,
      mode: "repo",
      primary: action === arm,
    });
  }

  async function copy() {
    recordClick("copy");
    window.clearTimeout(copyTimer.current);
    try {
      await copyPromptToClipboard(prompt, "repo");
      setCopyStatus("copied");
    } catch {
      setCopyStatus("failed");
    }
    copyTimer.current = window.setTimeout(() => setCopyStatus("ready"), 2_000);
  }

  const buildButton = (
    <div key="build" className="min-w-0">
      <CursorBuildButton prompt={prompt} experiment={arm ? {
        secondary: arm === "copy",
        onIntent: () => recordClick("build"),
      } : undefined} />
    </div>
  );
  const copyButton = arm ? (
    <button
      key="copy"
      type="button"
      onClick={() => void copy()}
      className={arm === "copy" ? PRIMARY : SECONDARY}
    >
      {copyStatus === "copied" ? "Copied!" : "Copy this"}
    </button>
  ) : null;

  return (
    <div ref={group} className="flex min-w-0 max-w-full flex-wrap items-center justify-end gap-2">
      {arm === "build" ? [copyButton, buildButton] : [buildButton, copyButton]}
      {copyStatus === "failed" && <span role="status" className="text-xs text-red-700">Could not copy</span>}
    </div>
  );
}
