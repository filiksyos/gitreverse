import { track } from "@vercel/analytics";
import { trackUmami } from "./umami";

export const PROMPT_COPY_SUCCEEDED = "gitreverse:prompt-copy-succeeded";
export type PromptCopyMode = "repo" | "website";

export async function copyPromptToClipboard(
  prompt: string,
  mode: PromptCopyMode,
): Promise<void> {
  const urlAtCopy = location.href;
  await navigator.clipboard.writeText(prompt);

  // Count successful copies only. Never send the clipboard contents.
  track("Prompt Copied", { mode });
  trackUmami({ name: "prompt_copy", mode });
  if (location.href === urlAtCopy) {
    document.dispatchEvent(new CustomEvent(PROMPT_COPY_SUCCEEDED, { detail: { mode } }));
  }
}
