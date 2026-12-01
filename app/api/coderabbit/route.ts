export const dynamic = "force-dynamic";

const REVIEW_AFFILIATE_URL = "https://coderabbit.link/hPCDH0Q";

export function GET(): Response {
  return new Response(null, {
    status: 302,
    headers: {
      Location: REVIEW_AFFILIATE_URL,
      "Cache-Control": "private, no-store, max-age=0",
    },
  });
}
