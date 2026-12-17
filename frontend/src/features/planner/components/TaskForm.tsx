import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "../../../shared/components/Button";
import { fieldClass, TextInput } from "../../../shared/components/TextInput";
import { cn } from "../../../shared/lib/cn";
import type { Repeat, Task, TaskInput } from "../../../shared/types/api";
import { fromLocalInput, toLocalInput } from "../dates";

const MAX_TITLE = 200; // core/constants.py MAX_TASK_TITLE_LENGTH
const REPEATS: { value: Repeat; label: string }[] = [
  { value: "none", label: "Once" },
  { value: "daily", label: "Every day" },
  { value: "weekly", label: "Every week" },
];

type Props = {
  initial?: Task;
  submitLabel: string;
  onSubmit: (task: TaskInput) => unknown;
  /** One line (adding) or stacked fields (editing in a dialog). */
  layout?: "row" | "stacked";
};

/** Title, due date, reminder time and repeat: for a new task or to edit one. */
export function TaskForm({ initial, submitLabel, onSubmit, layout = "row" }: Props) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [due, setDue] = useState(initial?.due_date ?? "");
  const [remind, setRemind] = useState(toLocalInput(initial?.remind_at ?? null));
  const [repeat, setRepeat] = useState<Repeat>(initial?.repeat ?? "none");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    const remindAt = fromLocalInput(remind);
    await onSubmit({
      title: title.trim(),
      due_date: due || null,
      remind_at: remindAt,
      repeat: remindAt ? repeat : "none",
    });
    if (!initial) {
      setTitle("");
      setDue("");
      setRemind("");
      setRepeat("none");
    }
  };

  const stacked = layout === "stacked";
  return (
    <form
      onSubmit={(event) => void submit(event)}
      className={cn("flex gap-2", stacked ? "flex-col" : "flex-wrap items-end")}
    >
      <Labeled label="Task" grow>
        <TextInput
          value={title}
          maxLength={MAX_TITLE}
          placeholder="Add a task, e.g. Review chapter 3"
          onChange={(event) => setTitle(event.target.value)}
        />
      </Labeled>
      <Labeled label="Due">
        <input
          type="date"
          value={due}
          onChange={(event) => setDue(event.target.value)}
          className={cn(fieldClass, "w-36")}
        />
      </Labeled>
      <Labeled label="Remind me">
        <input
          type="datetime-local"
          value={remind}
          onChange={(event) => setRemind(event.target.value)}
          className={cn(fieldClass, "w-48")}
        />
      </Labeled>
      <Labeled label="Repeat">
        <select
          value={repeat}
          disabled={!remind}
          onChange={(event) => setRepeat(event.target.value as Repeat)}
          className={cn(fieldClass, "w-32 cursor-pointer")}
        >
          {REPEATS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </Labeled>
      <Button type="submit" disabled={!title.trim()} className={stacked ? "self-end" : ""}>
        {submitLabel}
      </Button>
    </form>
  );
}

function Labeled({
  label,
  grow,
  children,
}: {
  label: string;
  grow?: boolean;
  children: ReactNode;
}) {
  return (
    <label className={cn("flex flex-col gap-1 text-xs text-fg-subtle", grow && "min-w-48 flex-1")}>
      {label}
      {children}
    </label>
  );
}
