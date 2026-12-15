import { SegmentedControl } from "../../../shared/components/SegmentedControl";
import { Slider } from "../../../shared/components/Slider";
import { useStrictnessSetting } from "../hooks/useStrictnessSetting";
import {
  presetFor,
  STRICTNESS_PRESETS,
  THRESHOLD_MAX,
  THRESHOLD_MIN,
  THRESHOLD_STEP,
  type StrictnessPreset,
} from "../strictness";

const OPTIONS: { value: StrictnessPreset; label: string }[] = [
  { value: "relaxed", label: "Relaxed" },
  { value: "normal", label: "Normal" },
  { value: "strict", label: "Strict" },
];

const HINT =
  "How closely the file must match a question before the app answers from it. " +
  "Higher = fewer answers, but only when the file clearly covers the question. " +
  "Off-topic questions usually score about 0.40.";

/** Document mode strictness: three presets plus a slider for any value in between. */
export function StrictnessSetting() {
  const { threshold, saveError, setThreshold } = useStrictnessSetting();
  if (threshold === null) return null;

  return (
    <div className="flex flex-col gap-3">
      <SegmentedControl<StrictnessPreset | "custom">
        label="Strictness"
        value={presetFor(threshold)}
        options={OPTIONS}
        onChange={(preset) => preset !== "custom" && setThreshold(STRICTNESS_PRESETS[preset])}
      />
      <Slider
        key={threshold}
        label="Relevance threshold"
        value={threshold}
        min={THRESHOLD_MIN}
        max={THRESHOLD_MAX}
        step={THRESHOLD_STEP}
        format={(value) => value.toFixed(2)}
        hint={HINT}
        onCommit={setThreshold}
      />
      {saveError && <p className="text-sm text-danger">{saveError}</p>}
    </div>
  );
}
