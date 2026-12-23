import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import { copyPromptToClipboard } from "../lib/copy-prompt-to-clipboard";

function stubBrowser(
  t: TestContext,
  writeText: (text: string) => Promise<void>,
) {
  const events: unknown[][] = [];
  for (const [key, value] of Object.entries({
    navigator: { clipboard: { writeText } },
    location: { href: "https://gitreverse.com/repo/name" },
    document: { dispatchEvent: () => true },
    window: { va: (...args: unknown[]) => events.push(args) },
  })) {
    const original = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => {
      if (original) Object.defineProperty(globalThis, key, original);
      else Reflect.deleteProperty(globalThis, key);
    });
  }
  return events;
}

test("tracks a repo copy only after the clipboard write succeeds", async (t) => {
  const { promise, resolve } = Promise.withResolvers<void>();
  const events = stubBrowser(t, async (text) => {
    assert.equal(text, "repo prompt");
    return promise;
  });
  const copy = copyPromptToClipboard("repo prompt", "repo");
  assert.deepEqual(events, []);
  resolve();
  await copy;
  assert.deepEqual(events, [
    ["event", { name: "Prompt Copied", data: { mode: "repo" }, options: undefined }],
  ]);
});

test("tracks a website copy without including the prompt in analytics", async (t) => {
  const events = stubBrowser(t, async (text) => {
    assert.equal(text, "website prompt");
  });
  await copyPromptToClipboard("website prompt", "website");
  assert.deepEqual(events, [
    ["event", { name: "Prompt Copied", data: { mode: "website" }, options: undefined }],
  ]);
});

test("a failed clipboard write does not emit a copy event", async (t) => {
  const error = new Error("Clipboard permission denied");
  const events = stubBrowser(t, async () => {
    throw error;
  });
  await assert.rejects(copyPromptToClipboard("repo prompt", "repo"), error);
  assert.deepEqual(events, []);
});
