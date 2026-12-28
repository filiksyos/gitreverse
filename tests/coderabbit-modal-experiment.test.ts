import assert from "node:assert/strict";
import test from "node:test";

import {
  enrollModalTab, firstModalStep, isModalExperimentActive,
  MODAL_EXPERIMENT_END_UTC, MODAL_EXPERIMENT_KEY, readModalEnrollment,
} from "../lib/coderabbit-modal-experiment";
import { safeEvent, trackModalExperimentStep, trackUmami } from "../lib/umami";

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
  };
}

test("equal assignment threshold, sticky in the tab, with no unique value", () => {
  const a = memoryStorage(), b = memoryStorage();
  assert.deepEqual(enrollModalTab(a, "repo", () => 0.49), { arm: "timer_or_copy", mode: "repo", seen: [] });
  assert.deepEqual(enrollModalTab(b, "website", () => 0.5), { arm: "copy_only", mode: "website", seen: [] });
  assert.equal(enrollModalTab(a, "website", () => 1)?.arm, "timer_or_copy");
  assert.equal(readModalEnrollment(a)?.mode, "repo");
  assert.deepEqual(JSON.parse(a.getItem(MODAL_EXPERIMENT_KEY)!), { arm: "timer_or_copy", mode: "repo", seen: [] });
});

test("one first-step count per tab and no conversion without eligible result", () => {
  const storage = memoryStorage();
  assert.equal(firstModalStep(storage, "click"), null);
  enrollModalTab(storage, "repo", () => 0.9);
  assert.equal(firstModalStep(storage, "copy"), null);
  for (const step of ["eligible_result", "copy", "modal_impression", "click"] as const) {
    assert.ok(firstModalStep(storage, step));
    assert.equal(firstModalStep(storage, step), null);
  }
});

test("blocked storage fails closed and experiment ends at cutoff", () => {
  const storage = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } };
  assert.equal(enrollModalTab(storage, "website"), null);
  assert.equal(firstModalStep(storage, "eligible_result"), null);
  const end = Date.parse(MODAL_EXPERIMENT_END_UTC);
  assert.equal(isModalExperimentActive(end - 1), true);
  assert.equal(isModalExperimentActive(end), false);
});

test("experiment event sanitizer accepts only categorical dimensions", () => {
  const name = "coderabbit_modal_trigger_ab_v1";
  assert.deepEqual(safeEvent({ name, arm: "copy_only", mode: "repo", step: "click", click_surface: "other", prompt: "secret" } as never), {
    name, data: { arm: "copy_only", mode: "repo", step: "click", click_surface: "other" },
  });
  assert.equal(safeEvent({ name, arm: "internal-ID", mode: "repo", step: "copy" } as never), null);
  assert.equal(safeEvent({ name, arm: "copy_only", mode: "repo", step: "click", click_surface: "untrusted" } as never), null);
});

test("after enrollment, track first copy and CodeRabbit click, respecting GPC and expiry", (t) => {
  const storage = memoryStorage(), received: Array<Record<string, unknown>> = [];
  const nav = { doNotTrack: "0", globalPrivacyControl: false };
  const end = Date.parse(MODAL_EXPERIMENT_END_UTC);
  t.mock.method(Date, "now", () => end - 1);
  const fixtures = {
    window: { location: { hostname: "gitreverse.com", pathname: "/repo/private", search: "?url=secret" }, sessionStorage: storage, localStorage: memoryStorage() },
    navigator: nav,
    document: { referrer: "" },
    fetch: async (_url: string, options: RequestInit) => {
      assert.equal(options.credentials, "omit");
      assert.equal(options.referrerPolicy, "no-referrer");
      received.push(JSON.parse(options.body as string).payload);
      return {} as Response;
    },
  };
  for (const [key, value] of Object.entries(fixtures)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => { if (previous) Object.defineProperty(globalThis, key, previous); else Reflect.deleteProperty(globalThis, key); });
  }
  enrollModalTab(storage, "repo", () => 0.8);
  trackModalExperimentStep("eligible_result");
  trackUmami({ name: "prompt_copy", mode: "website" });
  trackUmami({ name: "prompt_copy", mode: "repo" });
  trackUmami({ name: "sponsor_click", sponsor: "afterpack", placement: "repo-card" });
  trackUmami({ name: "sponsor_click", sponsor: "coderabbit", placement: "repo-card" });
  trackUmami({ name: "sponsor_click", sponsor: "coderabbit", placement: "prompt-modal" });
  nav.globalPrivacyControl = true;
  trackModalExperimentStep("modal_impression");
  nav.globalPrivacyControl = false;
  t.mock.restoreAll();
  t.mock.method(Date, "now", () => end);
  trackModalExperimentStep("modal_impression");
  const events = received.filter(event => event.name === "coderabbit_modal_trigger_ab_v1");
  assert.deepEqual(events.map(event => event.data), [
    { arm: "copy_only", mode: "repo", step: "eligible_result" },
    { arm: "copy_only", mode: "repo", step: "copy" },
    { arm: "copy_only", mode: "repo", step: "click", click_surface: "other" },
  ]);
  assert.doesNotMatch(JSON.stringify(events), /private|secret|sessionId|visitId/);
});
