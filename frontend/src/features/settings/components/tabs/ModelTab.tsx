import { SegmentedControl } from "../../../../shared/components/SegmentedControl";
import { Select } from "../../../../shared/components/Select";
import { Slider } from "../../../../shared/components/Slider";
import { Toggle } from "../../../../shared/components/Toggle";
import type { ModelSettings } from "../../../../shared/types/api";
import { useInstalledModels } from "../../hooks/useChatModelSetting";
import { useIndexSetting } from "../../hooks/useIndexSetting";
import type { GroupSaver } from "../../hooks/useSettings";
import { ModelPicker } from "../ModelPicker";
import { CloudModels } from "./CloudModels";
import { ReindexStatus } from "./ReindexStatus";
import { UserMemory } from "./UserMemory";

const CONTEXT_WINDOWS = ["2048", "4096", "8192", "16384"];
const KEEP_ALIVE = [
  { value: "1m", label: "1 min" },
  { value: "5m", label: "5 min" },
  { value: "30m", label: "30 min" },
  { value: "always", label: "Always" },
] as const;

const temperature = (value: number) => value.toFixed(1);

type Props = { model: ModelSettings; save: GroupSaver<"model"> };

/** Which models run (local Ollama, or Claude when allowed), how creative they are, and how much they remember. */
export function ModelTab({ model, save }: Props) {
  const installed = useInstalledModels();
  const index = useIndexSetting();
  return (
    <>
      <ModelPicker />
      <CloudModels cloudError={installed.cloudError} />
      <Select
        label="Grammar model"
        value={model.grammar_model}
        options={[{ value: "", label: "Same as the chat model" }, ...installed.local]}
        onChange={(grammar_model) => save({ grammar_model })}
        hint="A small model checks faster. One model for both uses less memory."
      />
      <Select
        label="Vision model"
        value={model.vision_model}
        options={installed.local}
        onChange={(vision_model) => save({ vision_model })}
        hint="Reads pictures and scanned PDFs. Needs a model with vision, e.g. qwen2.5vl:3b."
      />
      <div className="flex flex-col gap-2">
        <Select
          label="Embedding model"
          value={model.embedding_model}
          options={installed.embedding}
          onChange={(embedding_model) => index.save({ model: { embedding_model } })}
        />
        <ReindexStatus
          hint="Used to search imported files. Changing it re-indexes your files."
          isSaving={index.isSaving}
          queued={index.queued}
          error={index.error}
        />
      </div>
      <Slider
        key={`g${model.general_temperature}`}
        label="Creativity (general)"
        value={model.general_temperature}
        min={0}
        max={1}
        step={0.1}
        format={temperature}
        onCommit={(general_temperature) => save({ general_temperature })}
      />
      <Slider
        key={`d${model.doc_temperature}`}
        label="Creativity (document)"
        value={model.doc_temperature}
        min={0}
        max={0.5}
        step={0.1}
        format={temperature}
        hint="Keep it low so answers copy facts from the file."
        onCommit={(doc_temperature) => save({ doc_temperature })}
      />
      <Slider
        key={`m${model.memory_messages}`}
        label="Messages remembered in a chat"
        value={model.memory_messages}
        min={4}
        max={30}
        step={1}
        format={String}
        onCommit={(memory_messages) => save({ memory_messages })}
      />
      <UserMemory enabled={model.remember_me} onToggle={(remember_me) => save({ remember_me })} />
      <Select
        label="Context window"
        value={String(model.num_ctx)}
        options={CONTEXT_WINDOWS}
        onChange={(size) => save({ num_ctx: Number(size) as ModelSettings["num_ctx"] })}
        hint="Smaller is faster: 4096 suits most chats and files. Bigger remembers more of a long chat but needs more graphics memory, and can make answers several times slower."
      />
      <SegmentedControl
        label="Keep model loaded"
        value={model.keep_alive}
        options={[...KEEP_ALIVE]}
        onChange={(keep_alive) => save({ keep_alive })}
      />
      <Toggle
        label="Stream answers"
        checked={model.stream}
        onChange={(stream) => save({ stream })}
        hint="Off: the answer appears all at once when it is ready."
      />
    </>
  );
}
