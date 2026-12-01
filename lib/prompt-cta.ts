export type Arm = "copy" | "build";

export const REPO_CTA_START = Date.parse("2026-12-01T09:50:00.000Z");
export const TEST_ID = "repo-prompt-cta-label-v2";
export const DURATION_MS = 8 * 60 * 60 * 1000;
export const EXPOSURE_EVENT = "Repo Prompt CTA Exposed";
export const CLICK_EVENT = "Repo Prompt CTA Clicked";

export function active(start: number, now: number): boolean {
  return Number.isFinite(start) && now >= start && now < start + DURATION_MS;
}

export function assignArm(previous: string | null, random: number): Arm {
  return previous === "copy" || previous === "build"
    ? previous
    : random < 0.5 ? "copy" : "build";
}

export function label(arm: Arm | null): string {
  return arm === "copy" ? "Copy this" : arm === "build" ? "Build this" : "Copy";
}

type Storage = { getItem(key: string): string | null; setItem(key: string, value: string): void };

export function getArm(storage: Storage, start: number, now: number, random: () => number): Arm | null {
  if (!active(start, now)) return null;
  try {
    const key = `gitreverse:${TEST_ID}:${start}`;
    const previous = storage.getItem(key);
    if (previous === "copy" || previous === "build") return previous;
    const arm = assignArm(previous, random());
    storage.setItem(key, arm);
    return arm;
  } catch {
    // People with unavailable storage keep standard Copy and are not counted.
    return null;
  }
}
