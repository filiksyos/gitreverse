import { track } from "@vercel/analytics";

export async function copyPromptToClipboard(
  prompt: string,
  mode: "repo" | "website",
): Promise<void> {
  await navigator.clipboard.writeText(prompt);

  // Count successful copies only. Never send the clipboard contents.
  track("Prompt Copied", { mode });
}
