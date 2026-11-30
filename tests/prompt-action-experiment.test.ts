import assert from "node:assert/strict";
import test from "node:test";
import { choosePromptActionArm, promptActionActive, PROMPT_ACTION_START, PROMPT_ACTION_END } from "../lib/prompt-action-experiment";

test("only enrolls during the half-open week after CodeRabbit", () => {
  assert.ok(PROMPT_ACTION_START > Date.parse("2026-12-01T03:10:00Z"));
  assert.equal(PROMPT_ACTION_END - PROMPT_ACTION_START, 7 * 24 * 3600 * 1000);
  assert.equal(promptActionActive(PROMPT_ACTION_START - 1), false);
  assert.equal(promptActionActive(PROMPT_ACTION_START), true);
  assert.equal(promptActionActive(PROMPT_ACTION_END - 1), true);
  assert.equal(promptActionActive(PROMPT_ACTION_END), false);
});

test("splits evenly and reuses the existing arm", () => {
  assert.equal(choosePromptActionArm(null, 0.499), "copy");
  assert.equal(choosePromptActionArm(null, 0.5), "build");
  assert.equal(choosePromptActionArm("build", 0.01), "build");
  assert.equal(choosePromptActionArm("copy", 0.99), "copy");
});
