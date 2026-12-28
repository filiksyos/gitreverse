// One short-lived test. The arm and event flags stay in this tab; no ID is created.
export const MODAL_EXPERIMENT_END_UTC = "2027-01-04T15:05:00Z";
export const MODAL_EXPERIMENT_KEY = "gitreverse:coderabbit-modal-trigger-ab:v1";
const endsAt = Date.parse(MODAL_EXPERIMENT_END_UTC);

export type ModalArm = "timer_or_copy" | "copy_only";
export type ModalMode = "repo" | "website";
export type ModalStep = "eligible_result" | "modal_impression" | "copy" | "click";
export type ModalClickSurface = "modal" | "other";
type State = { arm: ModalArm; mode: ModalMode; seen: ModalStep[] };
type Store = Pick<Storage, "getItem" | "setItem">;

export function isModalExperimentActive(now = Date.now()) {
  return now < endsAt;
}

export function readModalEnrollment(storage: Store): State | null {
  try {
    const entry: unknown = JSON.parse(storage.getItem(MODAL_EXPERIMENT_KEY) ?? "null");
    if (!entry || typeof entry !== "object") return null;
    const { arm, mode, seen } = entry as State;
    if ((arm !== "timer_or_copy" && arm !== "copy_only") ||
        (mode !== "repo" && mode !== "website") || !Array.isArray(seen) ||
        seen.some(step => !["eligible_result", "modal_impression", "copy", "click"].includes(step))) return null;
    return { arm, mode, seen };
  } catch { return null; }
}

export function enrollModalTab(storage: Store, mode: ModalMode, draw = Math.random): State | null {
  try {
    const existing = readModalEnrollment(storage);
    if (existing) return existing;
    const enrollment: State = { arm: draw() < 0.5 ? "timer_or_copy" : "copy_only", mode, seen: [] };
    storage.setItem(MODAL_EXPERIMENT_KEY, JSON.stringify(enrollment));
    return enrollment;
  } catch { return null; }
}

export function firstModalStep(storage: Store, step: ModalStep): State | null {
  try {
    const state = readModalEnrollment(storage);
    if (!state || state.seen.includes(step) ||
        (step !== "eligible_result" && !state.seen.includes("eligible_result"))) return null;
    state.seen.push(step);
    storage.setItem(MODAL_EXPERIMENT_KEY, JSON.stringify(state));
    return state;
  } catch { return null; }
}
