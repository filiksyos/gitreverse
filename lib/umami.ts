import {
  firstModalStep, isModalExperimentActive, type ModalArm, type ModalClickSurface, type ModalStep,
} from "./coderabbit-modal-experiment";

/** Minimal, manually constructed Umami payloads. No third-party script, cookies,
 * session IDs, replay, arbitrary URLs, or storage beyond a visitor's opt-out. */
const ENDPOINT = "https://gateway.umami.is/api/send";
const siteId = () => process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID ?? "dc1a7a76-0b7c-4e03-8295-41c08d37d85e";
export const OPT_OUT_KEY = "gitreverse:umami-opt-out";
type Mode = "repo" | "website";
type Placement = "home-card" | "repo-card" | "website-card" | "prompt-modal" | "partner-preview";
export type AnalyticsEvent =
  | { name: "prompt_generation" | "prompt_copy"; mode: Mode }
  | { name: "sponsor_click"; sponsor: "coderabbit" | "afterpack" | "partner"; placement: Placement; trigger?: "prompt_timer" | "post_copy" }
  | { name: "community_download" }
  | { name: "coderabbit_modal_trigger_ab_v1"; arm: ModalArm; mode: Mode; step: ModalStep; click_surface?: ModalClickSurface };
type SafePage = { url: string; title: string };
type SafePayload = SafePage & { website: string; hostname: string; referrer: string; name?: AnalyticsEvent["name"]; data?: Record<string, string> };
const FIXED: Record<string, string> = {
  "/": "Home", "/community": "Community", "/community/make-post": "Community – Make post",
  "/library": "Library", "/history": "History", "/partner": "Sponsor", "/sponsor": "Sponsor",
  "/auth/callback": "Authentication", "/privacy": "Privacy",
};
const SOURCES = ["google.com", "github.com", "bing.com", "youtube.com", "reddit.com", "linkedin.com", "x.com", "twitter.com", "tiktok.com", "instagram.com", "facebook.com", "chatgpt.com", "t.me"] as const;
export function supportedHost(host: string) {
  return host === "gitreverse.com" || host === "www.gitreverse.com";
}
export function validWebsiteId(id: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}
export function safePage(pathname: string): SafePage {
  const path = pathname.replace(/\/+$/, "") || "/";
  let url = "/other", title = "Other";
  if (Object.hasOwn(FIXED, path)) { url = path; title = FIXED[path]; }
  else if (/^\/website\/[^/]+$/.test(path)) { url = "/website/reverse"; title = "Website reverse"; }
  else if (/^\/designs\/[^/]+$/.test(path)) { url = "/designs/view"; title = "Design system"; }
  else if (/^\/[^/]+\/[^/]+$/.test(path)) { url = "/repo/reverse"; title = "Repository reverse"; }
  return { url, title };
}
export function safeReferrer(value: string): string {
  try {
    const parsed = new URL(value);
    if (!["https:", "http:"].includes(parsed.protocol)) return "";
    const host = parsed.hostname.toLowerCase();
    if (supportedHost(host)) return "https://gitreverse.com/";
    const matched = SOURCES.find(source => host === source || host.endsWith("." + source));
    return matched ? "https://" + matched + "/" : "";
  } catch { return ""; }
}
export function navigationKey(path: string, search: string) {
  // Private navigation comparisons only. Never put these values in a payload.
  return /^\/website\/[^/]+$/.test(path)
    ? path + "\n" + (new URLSearchParams(search).get("url") || "")
    : path;
}
export function safeEvent(event: AnalyticsEvent): Pick<SafePayload, "name" | "data"> | null {
  switch (event.name) {
    case "prompt_generation": case "prompt_copy":
      return ["repo", "website"].includes(event.mode) ? { name: event.name, data: { mode: event.mode } } : null;
    case "sponsor_click": {
      if (!["coderabbit", "afterpack", "partner"].includes(event.sponsor) ||
          !["home-card", "repo-card", "website-card", "prompt-modal", "partner-preview"].includes(event.placement)) return null;
      const data: Record<string, string> = { sponsor: event.sponsor, placement: event.placement };
      if (event.trigger === "prompt_timer" || event.trigger === "post_copy") data.trigger = event.trigger;
      return { name: event.name, data };
    }
    case "coderabbit_modal_trigger_ab_v1": {
      const { arm, mode, step, click_surface } = event;
      if (!["timer_or_copy", "copy_only"].includes(arm) || !["repo", "website"].includes(mode) ||
          !["eligible_result", "modal_impression", "copy", "click"].includes(step)) return null;
      const data: Record<string, string> = { arm, mode, step };
      if (step === "click") {
        if (click_surface !== "modal" && click_surface !== "other") return null;
        data.click_surface = click_surface;
      }
      return { name: event.name, data };
    }
    case "community_download": return { name: event.name, data: { placement: "make-post" } };
    default: return null;
  }
}
let lastKey: string | null = null;
let previousPage: SafePage | null = null;
let referrer = "";
let localOptOut = false;
export function browserPrivacySignal() {
  if (typeof navigator === "undefined") return false;
  return navigator.doNotTrack === "1" ||
    (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
}
export function optedOut() {
  if (localOptOut || browserPrivacySignal()) return true;
  try { return typeof window !== "undefined" && window.localStorage.getItem(OPT_OUT_KEY) === "1"; }
  catch { return localOptOut; }
}
export function setUmamiOptOut(value: boolean) {
  localOptOut = value;
  try {
    if (value) window.localStorage.setItem(OPT_OUT_KEY, "1");
    else window.localStorage.removeItem(OPT_OUT_KEY);
  } catch { /* keep the objection in memory if storage is unavailable */ }
}
function enabled() {
  return validWebsiteId(siteId()) && typeof window !== "undefined" && typeof document !== "undefined" &&
    supportedHost(window.location?.hostname) && !optedOut();
}
function send(page: SafePage, event?: Pick<SafePayload, "name" | "data">) {
  if (!enabled()) return;
  const payload: SafePayload = { website: siteId(), hostname: "gitreverse.com", ...page, referrer, ...event };
  // Use Umami's documented collection API directly. Do not read the response
  // identifiers or forward cookies/HTTP Referer. Collection never gates the UI.
  try {
    void fetch(ENDPOINT, {
      method: "POST", headers: { "Content-Type": "application/json" },
      credentials: "omit", referrerPolicy: "no-referrer", keepalive: true,
      body: JSON.stringify({ type: "event", payload }),
    }).catch(() => {});
  } catch { /* analytics failures must not affect user actions */ }
}
export function observeUmamiNavigation() {
  if (!enabled()) return;
  const { pathname, search } = window.location;
  const key = navigationKey(pathname, search);
  if (key === lastKey) return;
  const page = safePage(pathname);
  referrer = previousPage ? "https://gitreverse.com" + previousPage.url : safeReferrer(document.referrer);
  lastKey = key; previousPage = page;
  send(page);
}
export function trackModalExperimentStep(step: ModalStep, click_surface?: ModalClickSurface) {
  // Do not set experiment flags when the visitor has opted out or the host is not supported.
  if (!isModalExperimentActive() || !enabled()) return;
  try {
    const state = firstModalStep(window.sessionStorage, step);
    if (!state) return;
    const safe = safeEvent({
      name: "coderabbit_modal_trigger_ab_v1", arm: state.arm, mode: state.mode, step, click_surface,
    });
    if (!safe) return;
    observeUmamiNavigation();
    send(safePage(window.location.pathname), safe);
  } catch { /* session storage/analytics must not affect the app */ }
}

export function trackUmami(event: AnalyticsEvent) {
  if (!enabled()) return;
  const safe = safeEvent(event);
  if (!safe) return;
  observeUmamiNavigation();
  send(safePage(window.location.pathname), safe);
  if (event.name === "prompt_copy") trackModalExperimentStep("copy");
  if (event.name === "sponsor_click" && event.sponsor === "coderabbit") {
    trackModalExperimentStep("click", event.placement === "prompt-modal" ? "modal" : "other");
  }
}
