/** No caller can pass arbitrary event parameters or URLs to GA4. */
export const GA4_ID = "G-BD9Z9NHSXF";
export const CONSENT_KEY = "gitreverse:ga4-consent:v1";
const FRAME_PATH = "/ga4-frame.html";
const ORIGIN = "https://gitreverse.com";
type Mode = "repo" | "website";
type Placement = "home-card" | "repo-card" | "website-card" | "prompt-modal" | "partner-preview";
type Page = { page_location: string; page_title: string };
type AnalyticsEvent =
  | { name: "prompt_generation"; mode: Mode }
  | { name: "prompt_copy"; mode: Mode }
  | { name: "sponsor_click"; sponsor: "coderabbit" | "afterpack" | "partner"; placement: Placement; trigger?: "prompt_timer" | "post_copy" }
  | { name: "community_download" };

export type Consent = "granted" | "denied";
export function supportedHost(host: string) {
  return host === "gitreverse.com" || host === "www.gitreverse.com";
}
export function safePage(pathname: string): Page {
  const path = pathname.replace(/\/+$/, "") || "/";
  const fixed: Record<string, string> = {
    "/": "Home", "/community": "Community", "/community/make-post": "Community – Make post",
    "/library": "Library", "/history": "History", "/partner": "Sponsor", "/sponsor": "Sponsor",
    "/auth/callback": "Authentication",
  };
  let route = "/other";
  let title = "Other";
  if (Object.hasOwn(fixed, path)) { route = path; title = fixed[path]; }
  else if (/^\/website\/[^/]+$/.test(path)) { route = "/website/reverse"; title = "Website reverse"; }
  else if (/^\/designs\/[^/]+$/.test(path)) { route = "/designs/view"; title = "Design system"; }
  else if (/^\/[^/]+\/[^/]+$/.test(path)) { route = "/repo/reverse"; title = "Repository reverse"; }
  return { page_location: ORIGIN + route, page_title: title + " | GitReverse" };
}
const KNOWN_REFERRERS = ["google.com", "github.com", "bing.com", "youtube.com", "reddit.com", "linkedin.com", "x.com", "twitter.com", "tiktok.com", "instagram.com", "facebook.com", "chatgpt.com", "t.me"] as const;
export function safeReferrer(referrer: string): string {
  try {
    const host = new URL(referrer).hostname.toLowerCase();
    if (supportedHost(host)) return ORIGIN + "/";
    const matched = KNOWN_REFERRERS.find((source) => host === source || host.endsWith("." + source));
    return matched ? "https://" + matched + "/" : "";
  } catch { return ""; }
}

/** Raw navigation keys are compared only in memory; they never enter a message or payload.
 * Query-only UI changes are not pageviews; a different website reverse target is. */
export function navigationKey(path: string, search: string) {
  return /^\/website\/[^/]+$/.test(path)
    ? path + "\n" + (new URLSearchParams(search).get("url") || "")
    : path;
}

type Message = { kind: "gr-ga4-event"; name: string; params: Record<string, string> };
let approved = false;
let ready = false;
let frame: HTMLIFrameElement | null = null;
let lastKey: string | null = null;
let previousPage: Page | null = null;
let currentReferrer = "";
let pending: Message[] = [];
function browserAvailable() {
  return typeof window !== "undefined" && typeof document !== "undefined" &&
    !!window.location && supportedHost(window.location.hostname);
}
export function readConsent(): Consent | null {
  if (!browserAvailable()) return null;
  try {
    const value = window.localStorage.getItem(CONSENT_KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch { return null; }
}
function send(name: string, params: Record<string, string>) {
  if (!approved || !frame) return;
  const message: Message = { kind: "gr-ga4-event", name, params };
  if (ready && frame.contentWindow) frame.contentWindow.postMessage(message, window.location.origin);
  else if (pending.length < 128) pending.push(message);
}
function onMessage(event: MessageEvent) {
  if (!approved || !frame || event.source !== frame.contentWindow ||
      event.origin !== window.location.origin || event.data?.kind !== "gr-ga4-ready") return;
  if (ready) return;
  ready = true;
  const queued = pending; pending = [];
  for (const message of queued) frame.contentWindow?.postMessage(message, window.location.origin);
}
function begin() {
  if (!browserAvailable() || !approved || frame) return;
  frame = document.createElement("iframe");
  frame.title = "Optional analytics";
  frame.hidden = true;
  frame.referrerPolicy = "no-referrer";
  frame.src = FRAME_PATH;
  window.addEventListener("message", onMessage);
  document.body.appendChild(frame);
}
export function observeNavigation() {
  if (!approved || !browserAvailable()) return;
  begin();
  const { pathname, search } = window.location;
  const key = navigationKey(pathname, search);
  if (key === lastKey) return;
  const page = safePage(pathname);
  const referrer = previousPage?.page_location ?? safeReferrer(document.referrer);
  lastKey = key;
  previousPage = page;
  currentReferrer = referrer;
  send("page_view", { ...page, page_referrer: referrer });
}
function stop() {
  approved = false;
  pending = [];
  if (frame?.contentWindow) {
    // Disable synchronously before removing the analytics document, including unload events.
    try { (frame.contentWindow as unknown as Record<string, unknown>)["ga-disable-" + GA4_ID] = true; } catch { /* frame not loaded */ }
  }
  frame?.remove(); frame = null; ready = false;
  if (browserAvailable()) {
    window.removeEventListener("message", onMessage);
    // Remove only this property's deliberately prefixed cookies; other tags are untouched.
    try {
      for (const cookie of document.cookie.split(";")) {
        const name = cookie.split("=")[0].trim();
        if (/^gr_ga4_(?:ga|gid|gat)(?:_|$)/.test(name)) {
          for (const domain of ["", "; domain=gitreverse.com", "; domain=" + window.location.hostname]) {
            document.cookie = name + "=; Max-Age=0; path=/" + domain + "; Secure; SameSite=Lax";
          }
        }
      }
    } catch { /* analytics storage is optional */ }
  }
  lastKey = null; previousPage = null; currentReferrer = "";
}
export function applyConsent(choice: Consent | null, persist = false) {
  if (!browserAvailable()) return;
  if (persist && choice !== null) {
    try { window.localStorage.setItem(CONSENT_KEY, choice); } catch { /* current-page consent still works */ }
  }
  if (choice !== "granted") { stop(); return; }
  if (!approved) { approved = true; begin(); observeNavigation(); }
}
export function trackGA4(event: AnalyticsEvent) {
  if (!approved || !browserAvailable()) return;
  observeNavigation();
  const page = safePage(window.location.pathname);
  const params: Record<string, string> = { ...page, page_referrer: currentReferrer };
  switch (event.name) {
    case "prompt_generation":
    case "prompt_copy":
      if (event.mode !== "repo" && event.mode !== "website") return;
      params.mode = event.mode; break;
    case "sponsor_click":
      if (!["coderabbit", "afterpack", "partner"].includes(event.sponsor) ||
          !["home-card", "repo-card", "website-card", "prompt-modal", "partner-preview"].includes(event.placement)) return;
      params.sponsor = event.sponsor; params.placement = event.placement;
      if (event.trigger === "prompt_timer" || event.trigger === "post_copy") params.trigger = event.trigger;
      break;
    case "community_download":
      params.placement = "make-post"; break;
    default: return;
  }
  send(event.name, params);
}
