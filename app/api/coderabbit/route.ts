export const dynamic = "force-dynamic";

const ORIGINAL_URL = "https://coderabbit.link/filiksyos-destaw";
const REVIEW_URL = "https://coderabbit.link/hPCDH0Q";
const STARTS_AT = Date.parse("2026-11-30T17:10:00.000Z");
const ENDS_AT = STARTS_AT + 10 * 60 * 60 * 1000;

// Resolve on click so cached pages and tabs left open cannot extend the test.
export function GET(): Response {
  const now = Date.now();
  const url = now >= STARTS_AT && now < ENDS_AT ? REVIEW_URL : ORIGINAL_URL;
  return new Response(null, {
    status: 302,
    headers: {
      Location: url,
      "Cache-Control": "private, no-store, max-age=0",
    },
  });
}
