# GitReverse GA4 (Project Exit)

**Stream:** G-BD9Z9NHSXF. Do not use the old G-THV8D1T07P stream. No Meta Pixel or changes to existing Vercel analytics are included in this change.

## Privacy design

- Basic opt-in: no Google script, tracking iframe or GA requests until explicit analytics consent. Reject works without affecting the product; Analytics preferences allows withdrawal. The consent choice is stored locally. Withdrawal disables the frame synchronously, discards its pending work and removes the dedicated GA cookies. Advertising storage, user data, personalization and Google signals are disabled.
- GA executes in a neutral same-origin document with no input fields, no query, a no-referrer policy, and a restricted CSP. The main app sends only enumerated, validated messages. This avoids giving Google's default tag an app document URL, title, query, repository slug, prompt, pasted URL, account details, or affiliate URL. It is not an origin/security sandbox; the Google script remains third-party JavaScript running after opt-in.
- Manual pageviews are keyed by actual pathname and, for the website reverse route, changed target URL (only compared in memory). Same-path UI query changes do not count. Distinct repository navigations count separately even though they share the neutral /repo/reverse label. Known referring platforms are reduced to fixed origin-only values; unknown external referrals are blank. No raw URL or query is included in the analytics payload. Normal GA protocol parameters, pseudonymous GA client/session IDs and consented device/browser information remain necessary for GA reporting; no app user ID, email or persistent app identifier is supplied.
- Only gitreverse.com and www.gitreverse.com activate the tag; arbitrary target-named subdomains are excluded to avoid leaking the target via the hostname. Retain Vercel for comparison. Google creates separate prefixed cookies (gr_ga4_ga and gr_ga4_ga_BD9Z9NHSXF) after consent only.
- Keep the stream's Enhanced Measurement disabled in the GA dashboard. Global and stream config both set send_page_view:false before tag initialization; the neutral frame never navigates, so automatic history events cannot observe the app's navigation. In the fetched runtime fixture, the tag's auto-event settings still appeared enabled; don't rely on remote settings alone. Recheck the stream controls before publishing, including automatic user-provided-data collection (leave disabled) and advertising features.
- User-facing consent text describes Google Analytics and its restricted use. GA reporting will undercount compared with all-traffic Vercel figures, as denied visitors are not counted in GA.

## Events

| Event | Allowed custom parameters | Meaning |
| --- | --- | --- |
| page_view | none | One manual view per tracked navigation. Neutral location, title and referrer only. |
| prompt_generation | mode: repo or website | Successful non-empty prompt API response, including cache responses; excludes SSR cached pages and failed generation. |
| prompt_copy | mode: repo or website | Successful clipboard write only. |
| sponsor_click | sponsor: coderabbit, afterpack or partner; placement; optional trigger | Outbound click (not a signup or revenue); timer/post-copy trigger only for modal. |
| community_download | placement: make-post | Launch video download click, not evidence of completed transfer. |

## Local QA (no production data)

- Run `pnpm test:ga4` and `pnpm exec tsc --noEmit`.
- For the real Google SDK wire-format test, obtain the Google SDK fixture from `https://www.googletagmanager.com/gtag/js?id=G-BD9Z9NHSXF` without executing it. With Playwright available locally, run `GA4_TAG_FIXTURE=/path/to/gtag.js CHROMIUM_PATH=/path/to/chromium node scripts/test-ga4-network.cjs` from the repo. The browser fixture fulfills all routes, including the Google script, and intercepts every collection request; no request reaches the property. The test exercises the actual parent module and analytics document, not a mock gtag function. It checks rejection, grant, repeat navigation dedupe, all four event types, a synthetic private title, private prompt, repo identifiers, URL, campaign/referrer and affiliate markers, separate stream ID, prefixed cookies and withdrawal. No production DB, affiliate or prompt-generation calls.
- Build with a random local-only VIEWS_IP_SALT (required by the existing app) using `pnpm build`. Then run `GA4_TAG_FIXTURE=/path/to/gtag.js CHROMIUM_PATH=/path/to/chromium node scripts/test-ga4-built-smoke.cjs` to exercise the production-built Home and Community download UI without hosting the site or sending collection requests.
- After approval and rollout, use the GA dashboard Real-time/DebugView on an approved harmless public-repo test to verify server-side receipt. Never send actual customer prompts, identifiers or pasted URLs. Do not use the old shared property. No deployment or merge was authorized for this implementation.
