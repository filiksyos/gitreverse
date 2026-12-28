import {
  WEBSITE_REVERSE_TIMEOUT_MESSAGE,
  WEBSITE_REVERSE_TIMEOUT_MS,
  withWebsiteDeadline,
} from "@/lib/website-reverse-deadline";
import type { WebsiteReverseResult } from "@/lib/website-reverse-engine";

export function websiteReverseStream(
  run: (signal: AbortSignal, onStatus: (message: string) => void) => Promise<WebsiteReverseResult>,
  requestSignal?: AbortSignal,
  timeoutMs = WEBSITE_REVERSE_TIMEOUT_MS
): ReadableStream<Uint8Array> {
  const cancellation = new AbortController();
  const signal = requestSignal ? AbortSignal.any([requestSignal, cancellation.signal]) : cancellation.signal;
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      let closed = false;
      const send = (event: string, data: unknown) => {
        if (!closed && !signal.aborted) {
          controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
        }
      };
      const heartbeat = setInterval(() => {
        if (!closed && !signal.aborted) controller.enqueue(encoder.encode(": heartbeat\n\n"));
      }, 10_000);
      const close = () => {
        if (closed) return;
        closed = true;
        clearInterval(heartbeat);
        signal.removeEventListener("abort", close);
        if (!cancellation.signal.aborted) controller.close();
      };
      signal.addEventListener("abort", close, { once: true });
      if (signal.aborted) {
        close();
        return;
      }
      send("status", { message: "Checking cache" });
      void (async () => {
        try {
          const result = await withWebsiteDeadline(signal, timeoutMs, (stageSignal) =>
            run(stageSignal, (message) => {
              if (!stageSignal.aborted) send("status", { message });
            })
          );
          if (!result.ok) send("error", { error: result.error });
          else send("done", { prompt: result.prompt, designPath: result.designPath, fromCache: result.fromCache });
        } catch {
          if (!signal.aborted) {
            console.log("[reverse-website] stream failed or reached deadline");
            send("error", { error: WEBSITE_REVERSE_TIMEOUT_MESSAGE });
          }
        } finally {
          close();
        }
      })();
    },
    cancel() {
      cancellation.abort();
    },
  });
}
