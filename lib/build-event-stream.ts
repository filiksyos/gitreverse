import { describeBuildActivity } from "./build-activity";

export function publicBuildEvents(body: ReadableStream<Uint8Array>) {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  let buffer = "";
  let lastPlanningEvent = 0;

  return body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      buffer += decoder.decode(chunk, { stream: true });
      while (true) {
        const separator = /\r?\n\r?\n/.exec(buffer);
        if (!separator) break;
        const event = buffer.slice(0, separator.index);
        buffer = buffer.slice(separator.index + separator[0].length);
        const lines = event.split(/\r?\n/);
        const type = lines.find((line) => line.startsWith("event:"))?.slice(6).trim();

        if (type === "thinking") {
          const now = Date.now();
          if (now - lastPlanningEvent < 2000) continue;
          lastPlanningEvent = now;
          const id = lines.find((line) => line.startsWith("id:"));
          controller.enqueue(encoder.encode(`${id ? id + "\n" : ""}event: planning\ndata: {}\n\n`));
        } else if (type === "tool_call") {
          const data = lines.filter((line) => line.startsWith("data:")).map((line) => line.slice(5).trimStart()).join("\n");
          try {
            const message = JSON.parse(data);
            if (typeof message.callId !== "string") continue;
            const label = describeBuildActivity(message);
            const id = lines.find((line) => line.startsWith("id:"));
            const publicData = { callId: message.callId, status: message.status, label };
            controller.enqueue(encoder.encode(`${id ? id + "\n" : ""}event: tool_call\ndata: ${JSON.stringify(publicData)}\n\n`));
          } catch {
            // Ignore malformed upstream tool events.
          }
        } else if (type === "assistant" || type === "status" || type === "result" || type === "done" || type === "heartbeat") {
          controller.enqueue(encoder.encode(event + "\n\n"));
        }
      }
    },
  }));
}
