"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useAppHref } from "@/lib/use-app-href";
import { usePathname, useSearchParams } from "next/navigation";
import { observeUmamiNavigation } from "@/lib/umami";

export function UmamiAnalytics() {
  const pathname = usePathname();
  const search = useSearchParams();
  useEffect(() => { observeUmamiNavigation(); }, [pathname, search]);
  return null;
}

export function AnalyticsPrivacyLink() {
  const href = useAppHref("/privacy");
  return <footer className="py-2 text-center text-xs text-zinc-500"><Link href={href} className="hover:underline">Privacy</Link></footer>;
}
