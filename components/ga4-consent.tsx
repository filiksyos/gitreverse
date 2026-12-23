"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { applyConsent, CONSENT_KEY, observeNavigation, readConsent, supportedHost, type Consent } from "@/lib/ga4";

export function GA4Consent() {
  const path = usePathname();
  const search = useSearchParams();
  const [available, setAvailable] = useState(false);
  const [choice, setChoice] = useState<Consent | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!supportedHost(window.location.hostname)) return;
    const sync = () => {
      const saved = readConsent();
      applyConsent(saved);
      setChoice(saved);
      setOpen(saved === null);
      setAvailable(true);
    };
    sync();
    const onStorage = (event: StorageEvent) => {
      if (event.key === CONSENT_KEY || event.key === null) sync();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  useEffect(() => { observeNavigation(); }, [path, search]);

  function choose(next: Consent) {
    applyConsent(next, true);
    setChoice(next);
    setOpen(false);
  }
  if (!available) return null;
  return (
    <aside aria-label="Analytics preferences" className="fixed bottom-3 left-3 z-40 max-w-[calc(100vw-1.5rem)]">
      {open ? (
        <div className="w-80 max-w-full rounded-xl border-2 border-zinc-900 bg-[#fffdf8] p-4 shadow-[3px_3px_0_#18181b]">
          <p className="text-sm font-semibold">Optional analytics</p>
          <p className="mt-1 text-xs leading-relaxed text-zinc-700">Allow Google Analytics to measure visits and product usage. We do not send your prompts, repository names, pasted URLs or account details. You can change this anytime.</p>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => choose("denied")} className="flex-1 rounded border-2 border-zinc-900 bg-white px-3 py-2 text-xs font-semibold">Reject</button>
            <button type="button" onClick={() => choose("granted")} className="flex-1 rounded border-2 border-zinc-900 bg-white px-3 py-2 text-xs font-semibold">Accept analytics</button>
          </div>
          {choice !== null && <button type="button" onClick={() => setOpen(false)} className="mt-2 text-xs underline">Close preferences</button>}
        </div>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className="rounded border border-zinc-300 bg-[#fffdf8] px-2 py-1 text-[11px] text-zinc-600">Analytics preferences</button>
      )}
    </aside>
  );
}
