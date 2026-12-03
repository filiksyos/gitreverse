import { createHmac } from "node:crypto";

type State =
  | { state: "hit"; prompt: string }
  | { state: "claimed"; lease: string }
  | { state: "pending" | "limited" | "monthly_limit" | "done" };

export function visitorKey(request: Request) {
  const ip = request.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() || "unknown";
  return createHmac("sha256", process.env.VIDREVERSE_CACHE_TOKEN || "").update(ip).digest("hex");
}

export async function videoCache(shortcode: string, data: {
  p_visitor?: string;
  p_lease?: string;
  p_prompt?: string;
}) {
  const { SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: key, VIDREVERSE_CACHE_TOKEN: token } = process.env;
  if (!url || !key || !token) throw new Error("Cache configuration is missing");
  const response = await fetch(new URL("/rest/v1/rpc/vidreverse_cache_request", url), {
    method: "POST",
    headers: { apikey: key, "Content-Type": "application/json" },
    body: JSON.stringify({ p_token: token, p_shortcode: shortcode, ...data }),
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) {
    console.error("[vidreverse] Supabase RPC returned", response.status);
    throw new Error("Cache request failed");
  }
  return await response.json() as State;
}
