import { test } from "node:test";
import assert from "node:assert/strict";
import { withWebsiteDeadline } from "../lib/website-reverse-deadline";
import { websiteReverseStream } from "../lib/website-reverse-stream";

test("deadline terminates a dependency that ignores cancellation and signals abort", async () => {
  let aborted = false;
  await assert.rejects(withWebsiteDeadline(undefined, 15, (signal) => {
    signal.addEventListener("abort", () => { aborted = true; });
    return new Promise<never>(() => {});
  }), { name: "TimeoutError" });
  assert.equal(aborted, true);
});

test("already canceled parent starts no work", async () => {
  const controller = new AbortController();
  controller.abort();
  let started = false;
  await assert.rejects(withWebsiteDeadline(controller.signal, 100, async () => {
    started = true;
  }), { name: "AbortError" });
  assert.equal(started, false);
});

test("successful streamed result emits exactly one done and closes", async () => {
  const body = websiteReverseStream(async (_signal, status) => {
    status("Generating");
    return { ok: true, prompt: "test prompt", designMd: "test design", designPath: null, fromCache: false };
  }, undefined, 100);
  const output = await new Response(body).text();
  assert.match(output, /event: status/);
  assert.match(output, /test prompt/);
  assert.equal((output.match(/event: done/g) ?? []).length, 1);
  assert.doesNotMatch(output, /event: error/);
});

test("provider error emits one terminal error and closes", async () => {
  const body = websiteReverseStream(async () => ({ ok: false, error: "retry", status: 502 }), undefined, 100);
  const output = await new Response(body).text();
  assert.equal((output.match(/event: error/g) ?? []).length, 1);
  assert.doesNotMatch(output, /event: done/);
});

test("stalled SSE emits one terminal retry error even when dependency ignores signal", async () => {
  let aborted = false;
  const body = websiteReverseStream((signal) => {
    signal.addEventListener("abort", () => { aborted = true; });
    return new Promise<never>(() => {});
  }, undefined, 15);
  const output = await new Response(body).text();
  assert.equal((output.match(/event: error/g) ?? []).length, 1);
  assert.match(output, /Please try again/);
  assert.equal(aborted, true);
});

test("reader cancellation aborts pending work without writing after close", async () => {
  let aborted = false;
  const body = websiteReverseStream((signal) => {
    signal.addEventListener("abort", () => { aborted = true; });
    return new Promise<never>(() => {});
  }, undefined, 100);
  const reader = body.getReader();
  await reader.read();
  await reader.cancel();
  assert.equal(aborted, true);
});
