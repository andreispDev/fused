import { Bell, CalendarDays, Pencil, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { Checkbox } from "../../../shared/components/Checkbox";
import { Menu } from "../../../shared/components/Menu";
import { cn } from "../../../shared/lib/cn";
import type { Task } from "../../../shared/types/api";
import { formatDay, formatWhen, localDate } from "../dates";

const REPEAT_TEXT = { none: "", daily: " · every day", weekly: " · every week" } as const;

type Props = {
  task: Task;
  onDone: (done: boolean) => void;
  onEdit?: () => void;
  onDelete?: () => void;
  /** e.g. the project's name, in the Today view. */
  aside?: ReactNode;
};

/** One task: tick it done; its due date and reminder; edit or delete from the ⋯ menu. */
export function TaskRow({ task, onDone, onEdit, onDelete, aside }: Props) {
  const isLate = !task.done && task.due_date !== null && task.due_date < localDate();
  const items = [
    ...(onEdit ? [{ label: "Edit…", icon: Pencil, onSelect: onEdit }] : []),
    ...(onDelete
      ? [{ label: "Delete", icon: Trash2, onSelect: onDelete, tone: "danger" as const }]
      : []),
  ];
  return (
    <li className="group flex min-h-10 items-center gap-3 rounded-lg px-3 py-1.5 hover:bg-muted">
      <Checkbox label={`Done: ${task.title}`} checked={task.done} onChange={onDone} />
      <div className="min-w-0 flex-1">
        <p className={cn("truncate text-sm", task.done && "text-fg-subtle line-through")}>
          {task.title}
        </p>
        <div className="flex flex-wrap gap-x-3 text-xs text-fg-subtle">
          {task.due_date && (
            <span className={cn("inline-flex items-center gap-1", isLate && "text-danger")}>
              <CalendarDays className="size-3" aria-hidden="true" />
              {isLate ? "Overdue: " : "Due "}
              {formatDay(task.due_date)}
            </span>
          )}
          {task.remind_at && !task.done && (
            <span className="inline-flex items-center gap-1">
              <Bell className="size-3" aria-hidden="true" />
              {task.reminded ? "Reminded " : ""}
              {formatWhen(task.remind_at)}
              {REPEAT_TEXT[task.repeat]}
            </span>
          )}
          {task.reminder_missed && !task.done && (
            <span className="text-warning">Missed reminder</span>
          )}
          {aside}
        </div>
      </div>
      {items.length > 0 && (
        <Menu
          label={`Options for ${task.title}`}
          items={items}
          className="opacity-0 group-focus-within:opacity-100 group-hover:opacity-100"
        />
      )}
    </li>
  );
}
