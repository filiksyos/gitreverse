"use client";

import { track } from "@vercel/analytics";
import { useEffect, useRef, useState } from "react";
import {
  active, CLICK_EVENT, DURATION_MS, EXPOSURE_EVENT, getArm, label, TEST_ID, type Arm,
} from "@/lib/prompt-cta";

type Props = {
  startsAt: number;
  copied: boolean;
  onCopy: () => void | Promise<void>;
};

export function RepoPromptCta({ startsAt, copied, onCopy }: Props) {
  const [arm, setArm] = useState<Arm | null>(null);
  const [ready, setReady] = useState(false);
  const [buildNote, setBuildNote] = useState(false);
  const exposed = useRef<Arm | null>(null);
  const fields = { experiment: TEST_ID, surface: "repo" };

  useEffect(() => {
    let timer: number | undefined;
    function refresh() {
      window.clearTimeout(timer);
      const now = Date.now();
      let nextArm: Arm | null = null;
      try {
        nextArm = getArm(window.localStorage, startsAt, now,
          () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32);
      } catch {
        // Accessing the browser storage object itself can throw.
      }
      setArm(nextArm);
      setReady(true);
      const next = now < startsAt ? startsAt : startsAt + DURATION_MS;
      if (Number.isFinite(next) && next > now) timer = window.setTimeout(refresh, next - now);
    }
    refresh();
    window.addEventListener("pageshow", refresh);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pageshow", refresh);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [startsAt]);

  function trackExposure(variant: Arm) {
    if (exposed.current === variant) return;
    exposed.current = variant;
    track(EXPOSURE_EVENT, { ...fields, arm: variant });
  }

  useEffect(() => {
    if (arm && active(startsAt, Date.now()) && exposed.current !== arm) {
      exposed.current = arm;
      track(EXPOSURE_EVENT, { experiment: TEST_ID, surface: "repo", arm });
    }
  }, [arm, startsAt]);

  function click() {
    const variant = active(startsAt, Date.now()) ? arm : null;
    if (variant) {
      trackExposure(variant);
      track(CLICK_EVENT, { ...fields, arm: variant });
    }
    if (variant === "build") setBuildNote(true);
    else void onCopy();
  }

  return (
    <div className="flex shrink-0 flex-col items-end gap-2">
      <div className="group relative">
        <div className="absolute inset-0 translate-x-0.5 translate-y-0.5 rounded bg-zinc-900" />
        <button
          type="button"
          disabled={!ready}
          onClick={click}
          className={`relative z-10 rounded border-[3px] border-zinc-900 bg-[#ffc480] px-3 py-1.5 text-xs font-medium text-zinc-900 transition-transform group-hover:-translate-x-px group-hover:-translate-y-px ${arm ? "min-w-24 whitespace-nowrap" : ""}`}
        >
          {copied && arm !== "build" ? "Copied!" : label(arm)}
        </button>
      </div>
      {arm === "build" && buildNote ? (
        <div className="flex flex-wrap items-center justify-end gap-2 text-xs text-zinc-700">
          <span role="status">Building in GitReverse isn’t available yet.</span>
          <button type="button" className="underline" onClick={() => void onCopy()}>
            {copied ? "Copied!" : "Copy prompt"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
