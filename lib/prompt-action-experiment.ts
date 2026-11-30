export const PROMPT_ACTION_START = Date.parse("2026-12-01T03:20:00Z");
export const PROMPT_ACTION_END = Date.parse("2026-12-08T03:20:00Z");
export const PROMPT_ACTION_KEY = "gitreverse:prompt-action-v1";

export type PromptActionArm = "copy" | "build";

export function promptActionActive(now: number): boolean {
  return now >= PROMPT_ACTION_START && now < PROMPT_ACTION_END;
}

export function choosePromptActionArm(saved: string | null, draw: number): PromptActionArm {
  return saved === "copy" || saved === "build" ? saved : draw < 0.5 ? "copy" : "build";
}
