import { useState } from "react";
import { ConfirmDialog } from "../../../shared/components/ConfirmDialog";
import { Dialog } from "../../../shared/components/Dialog";
import type { Task } from "../../../shared/types/api";
import { useTasks } from "../hooks/useTasks";
import { TaskForm } from "./TaskForm";
import { TaskRow } from "./TaskRow";

/** A project's tasks: add one, tick them done, edit or delete them. */
export function TasksPanel({ projectId }: { projectId: string }) {
  const { tasks, create, update, remove, error } = useTasks(projectId);
  const [editing, setEditing] = useState<Task | null>(null);
  const [doomed, setDoomed] = useState<Task | null>(null);
  const open = tasks.filter((task) => !task.done);
  const done = tasks.filter((task) => task.done);
  const row = (task: Task) => (
    <TaskRow
      key={task.id}
      task={task}
      onDone={(isDone) => update(task.id, { done: isDone })}
      onEdit={() => setEditing(task)}
      onDelete={() => setDoomed(task)}
    />
  );

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-6">
      <TaskForm submitLabel="Add" onSubmit={create} />
      {error && <p className="text-sm text-danger">{error}</p>}
      {tasks.length === 0 ? (
        <p className="text-sm text-fg-subtle">
          No tasks yet. Add one above, with a due date or a reminder.
        </p>
      ) : (
        <ul className="stagger flex flex-col gap-0.5" aria-label="Tasks">
          {open.map(row)}
        </ul>
      )}
      {done.length > 0 && (
        <details className="group">
          <summary className="cursor-pointer px-3 text-xs font-medium text-fg-subtle">
            Done ({done.length})
          </summary>
          <ul className="mt-1 flex flex-col gap-0.5" aria-label="Done tasks">
            {done.map(row)}
          </ul>
        </details>
      )}
      <Dialog
        title="Edit task"
        isOpen={editing !== null}
        onClose={() => setEditing(null)}
        size="wide"
      >
        {editing && (
          <TaskForm
            key={editing.id}
            initial={editing}
            layout="stacked"
            submitLabel="Save"
            onSubmit={(changes) => {
              update(editing.id, changes);
              setEditing(null);
            }}
          />
        )}
      </Dialog>
      <ConfirmDialog
        title="Delete task?"
        message={`"${doomed?.title ?? ""}" and its reminder will be deleted.`}
        confirmLabel="Delete task"
        isOpen={doomed !== null}
        onConfirm={() => {
          if (doomed) remove(doomed.id);
          setDoomed(null);
        }}
        onCancel={() => setDoomed(null)}
      />
    </div>
  );
}
