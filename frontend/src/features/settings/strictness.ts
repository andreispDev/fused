// Mirrors backend DocumentSettings.threshold (schemas/settings.py); the backend validates again.
export const THRESHOLD_MIN = 0.2;
export const THRESHOLD_MAX = 0.8;
export const THRESHOLD_STEP = 0.05;

export type StrictnessPreset = "relaxed" | "normal" | "strict";
export const STRICTNESS_PRESETS: Record<StrictnessPreset, number> = {
  relaxed: 0.35,
  normal: 0.45,
  strict: 0.6,
};

/** The preset a threshold matches, or "custom" for any other slider value. */
export function presetFor(threshold: number): StrictnessPreset | "custom" {
  const match = Object.entries(STRICTNESS_PRESETS).find(
    ([, value]) => Math.abs(value - threshold) < THRESHOLD_STEP / 2,
  );
  return match ? (match[0] as StrictnessPreset) : "custom";
}

/** Slider steps are floats (0.45000000000000007); store two decimals. */
export function roundThreshold(value: number): number {
  return Math.round(value * 100) / 100;
}
