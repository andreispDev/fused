import { SegmentedControl } from "../../../shared/components/SegmentedControl";
import type { SummaryStyle } from "../../../shared/types/api";
import { useSummaryStyleSetting } from "../hooks/useSummaryStyleSetting";

const OPTIONS: { value: SummaryStyle; label: string }[] = [
  { value: "short", label: "Short" },
  { value: "detailed", label: "Detailed" },
  { value: "bullets", label: "Bullets" },
];

/** Summary style for the Summarize button (Key points are always bullets). */
export function SummaryStyleSetting() {
  const { style, saveError, setStyle } = useSummaryStyleSetting();
  if (style === null) return null;

  return (
    <div className="flex flex-col gap-2">
      <SegmentedControl label="Summary style" value={style} options={OPTIONS} onChange={setStyle} />
      {saveError && <p className="text-sm text-danger">{saveError}</p>}
    </div>
  );
}
