/* The tag runs on a neutral, referrer-free document. It never receives app URLs,
   DOM content, search values or auth state from the parent. */
(() => {
  "use strict";
  const id = "G-BD9Z9NHSXF";
  const origin = location.origin;
  if (parent === window || !["gitreverse.com", "www.gitreverse.com"].includes(location.hostname)) return;
  const prefix = "https://gitreverse.com";
  const pages = new Map([
    ["/", "Home"], ["/community", "Community"], ["/community/make-post", "Community – Make post"],
    ["/library", "Library"], ["/history", "History"], ["/partner", "Sponsor"], ["/sponsor", "Sponsor"],
    ["/auth/callback", "Authentication"], ["/website/reverse", "Website reverse"],
    ["/designs/view", "Design system"], ["/repo/reverse", "Repository reverse"], ["/other", "Other"],
  ]);
  const allowedRefs = new Set(["", ...Array.from(pages.keys(), path => prefix + path),
    ...["google.com", "github.com", "bing.com", "youtube.com", "reddit.com", "linkedin.com", "x.com", "twitter.com", "tiktok.com", "instagram.com", "facebook.com", "chatgpt.com", "t.me"].map(host => "https://" + host + "/")]);
  let initialized = false;
  function start(context) {
    if (initialized) return;
    initialized = true;
    window.dataLayer = [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("consent", "default", { analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
    window.gtag("consent", "update", { analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
    window.gtag("set", { ...context, send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false, ads_data_redaction: true, cookie_prefix: "gr_ga4", cookie_flags: "SameSite=Lax;Secure", cookie_expires: 15552000 });
    window.gtag("js", new Date());
    window.gtag("config", id, {
      send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
      cookie_prefix: "gr_ga4", cookie_flags: "SameSite=Lax;Secure", cookie_expires: 15552000,
      ...context,
    });
    const script = document.createElement("script");
    script.async = true;
    script.referrerPolicy = "no-referrer";
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
    document.head.appendChild(script);
  }
  addEventListener("message", event => {
    if (event.source !== parent || event.origin !== origin || event.data?.kind !== "gr-ga4-event" || window["ga-disable-" + id]) return;
    const { name, params: p } = event.data;
    if (!p || typeof p.page_location !== "string" || !p.page_location.startsWith(prefix)) return;
    const path = p.page_location.slice(prefix.length);
    if (!pages.has(path) || p.page_title !== pages.get(path) + " | GitReverse" || !allowedRefs.has(p.page_referrer)) return;
    const context = {page_location: p.page_location, page_title: p.page_title, page_referrer: p.page_referrer};
    const safe = { ...context, send_to: id };
    if (name === "prompt_generation" || name === "prompt_copy") {
      if (!["repo","website"].includes(p.mode)) return;
      safe.mode = p.mode;
    } else if (name === "sponsor_click") {
      if (!["coderabbit","afterpack","partner"].includes(p.sponsor) ||
          !["home-card","repo-card","website-card","prompt-modal","partner-preview"].includes(p.placement)) return;
      safe.sponsor = p.sponsor; safe.placement = p.placement;
      if (["prompt_timer","post_copy"].includes(p.trigger)) safe.trigger = p.trigger;
    } else if (name === "community_download") {
      safe.placement = "make-post";
    } else if (name !== "page_view") return;
    // Require a granted, manual initial pageview before creating the tag.
    if (!initialized && name !== "page_view") return;
    start(context);
    window.gtag("set", context);
    window.gtag("event", name, safe);
  });
  parent.postMessage({kind: "gr-ga4-ready"}, origin);
})();
