import { track } from "@vercel/analytics";
import { trackUmami } from "./umami";

export type PromptCopyMode = "repo" | "website";

export async function copyPromptToClipboard(
  prompt: string,
  mode: PromptCopyMode,
): Promise<void> {
  await navigator.clipboard.writeText(prompt);

  // Count successful copies only. Never send the clipboard contents.
  track("Prompt Copied", { mode });
  trackUmami({ name: "prompt_copy", mode });
}
