import assert from "node:assert/strict";
import { test } from "node:test";
import { describeBuildActivity } from "../lib/build-activity";

test("describes edits and checks from actual tool arguments", () => {
  assert.equal(describeBuildActivity({ name: "edit_file", args: { path: "/agent/project/app/page.tsx" } }), "Editing project/app/page.tsx");
  assert.equal(describeBuildActivity({ name: "run_terminal_cmd", args: { command: "pnpm run build" } }), "Compiling the project");
  assert.equal(describeBuildActivity({ name: "run_terminal_cmd", args: { command: "node --test" } }), "Running the project tests");
});

test("keeps raw commands and paths outside the project out of the activity log", () => {
  assert.equal(describeBuildActivity({ name: "run_terminal_cmd", args: { command: "echo SUPER_SECRET" } }), undefined);
  assert.equal(describeBuildActivity({ name: "read_file", args: { path: "/home/user/.env" } }), undefined);
  assert.equal(describeBuildActivity({ name: "read_file", args: { path: "/agent/../.env" } }), undefined);
});
