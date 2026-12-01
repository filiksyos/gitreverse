import assert from "node:assert/strict";
import test from "node:test";
import { active, assignArm, DURATION_MS, getArm, label } from "../lib/prompt-cta.ts";

const start = 1_800_000_000_000;
test("starts and stops on time", () => {
  assert.equal(DURATION_MS, 28_800_000);
  assert.equal(active(start, start - 1), false);
  assert.equal(active(start, start), true);
  assert.equal(active(start, start + DURATION_MS - 1), true);
  assert.equal(active(start, start + DURATION_MS), false);
  assert.equal(active(NaN, start), false);
});
test("uses equal assignment and exact labels", () => {
  assert.equal(assignArm(null, 0.4999), "copy");
  assert.equal(assignArm(null, 0.5), "build");
  assert.deepEqual([label("copy"), label("build"), label(null)], ["Copy this", "Build this", "Copy"]);
});
test("keeps the same browser arm and restores Copy at cutoff", () => {
  const data = new Map();
  const storage = {getItem: (key) => data.get(key), setItem: (key, value) => data.set(key, value)};
  assert.equal(getArm(storage, start, start, () => 0.99), "build");
  assert.equal(getArm(storage, start, start + 2, () => 0.01), "build");
  assert.equal(getArm(storage, start, start + DURATION_MS, () => 0.99), null);
  assert.equal(getArm(storage, start - 10, start, () => 0.01), "copy");
});
test("storage failure falls back to untracked Copy", () => {
  const denied = {getItem: () => null, setItem: () => { throw Error("denied"); }};
  assert.equal(getArm(denied, start, start, () => 0.99), null);
});
