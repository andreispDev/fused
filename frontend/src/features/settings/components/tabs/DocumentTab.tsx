import { SegmentedControl } from "../../../../shared/components/SegmentedControl";
import { Select } from "../../../../shared/components/Select";
import { Slider } from "../../../../shared/components/Slider";
import { Toggle } from "../../../../shared/components/Toggle";
import type { DocumentSettings } from "../../../../shared/types/api";
import { useIndexSetting } from "../../hooks/useIndexSetting";
import type { GroupSaver } from "../../hooks/useSettings";
import { StrictnessSetting } from "../StrictnessSetting";
import { ReindexStatus } from "./ReindexStatus";

const SUMMARY_STYLES = [
  { value: "short", label: "Short" },
  { value: "detailed", label: "Detailed" },
  { value: "bullets", label: "Bullets" },
] as const;

const CHUNK_SIZES = [
  { value: "500", label: "500" },
  { value: "800", label: "800" },
  { value: "1200", label: "1200" },
];

const CHAT_FILES_LIMITS = [
  { value: "100", label: "100 MB" },
  { value: "200", label: "200 MB" },
  { value: "500", label: "500 MB" },
  { value: "1000", label: "1 GB" },
];

const AUTO_DELETE = [
  { value: "0", label: "Never" },
  { value: "1", label: "After 1 day" },
  { value: "7", label: "After 7 days" },
  { value: "30", label: "After 30 days" },
];

type Props = { document: DocumentSettings; save: GroupSaver<"document"> };

/** Document mode: how strictly answers stick to the file, and how files are kept. */
export function DocumentTab({ document, save }: Props) {
  const index = useIndexSetting();
  return (
    <>
      <StrictnessSetting />
      <Toggle
        label="Show sources under answers"
        checked={document.show_sources}
        onChange={(show_sources) => save({ show_sources })}
      />
      <Slider
        key={document.top_k}
        label="Passages to read per question"
        value={document.top_k}
        min={3}
        max={10}
        step={1}
        format={String}
        hint="More passages = fuller answers, but slower."
        onCommit={(top_k) => save({ top_k })}
      />
      <SegmentedControl
        label="Summary style"
        value={document.summary_style}
        options={[...SUMMARY_STYLES]}
        onChange={(summary_style) => save({ summary_style })}
      />
      <Toggle
        label="Allow analogies in document answers"
        checked={document.analogies}
        onChange={(analogies) => save({ analogies })}
        hint="Always labeled “not from the document”. They add no facts."
      />
      <div className="flex flex-col gap-2">
        <SegmentedControl
          label="Chunk size (words per passage)"
          value={String(document.chunk_size)}
          options={CHUNK_SIZES}
          onChange={(size) =>
            index.save({ document: { chunk_size: Number(size) as DocumentSettings["chunk_size"] } })
          }
        />
        <ReindexStatus
          hint="Changing it re-indexes your files."
          isSaving={index.isSaving}
          queued={index.queued}
          error={index.error}
        />
      </div>
      <Select
        label="Total file size per chat"
        hint="The most all of one chat's files can add up to."
        value={String(document.max_chat_files_mb)}
        options={CHAT_FILES_LIMITS}
        onChange={(mb) => save({ max_chat_files_mb: Number(mb) })}
      />
      <Select
        label="Auto-delete uploaded files"
        value={String(document.auto_delete_days)}
        options={AUTO_DELETE}
        onChange={(days) =>
          save({ auto_delete_days: Number(days) as DocumentSettings["auto_delete_days"] })
        }
      />
    </>
  );
}
