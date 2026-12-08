import { track } from "@vercel/analytics";

export const PROMPT_COPY_SUCCEEDED = "gitreverse:prompt-copy-succeeded";
export type PromptCopyMode = "repo" | "website";

export async function copyPromptToClipboard(
  prompt: string,
  mode: PromptCopyMode,
): Promise<void> {
  await navigator.clipboard.writeText(prompt);

  // Count successful copies only. Never send the clipboard contents.
  track("Prompt Copied", { mode });
  document.dispatchEvent(new CustomEvent(PROMPT_COPY_SUCCEEDED, { detail: { mode } }));
}
