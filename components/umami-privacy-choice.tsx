"use client";
import { useEffect, useState } from "react";
import { browserPrivacySignal, optedOut, setUmamiOptOut } from "@/lib/umami";

export function UmamiPrivacyChoice() {
  const [off, setOff] = useState<boolean | null>(null);
  const [signal, setSignal] = useState(false);
  useEffect(() => { setSignal(browserPrivacySignal()); setOff(optedOut()); }, []);
  if (off === null) return null;
  return signal ? <p className="text-sm">Your browser's privacy signal is respected. Umami tracking is off.</p> :
    <label className="flex items-center gap-3 text-sm">
      <input type="checkbox" checked={off} onChange={event => {
        setUmamiOptOut(event.target.checked);
        setOff(event.target.checked);
      }} />
      Opt out of Umami analytics on this browser
    </label>;
}
