import { BellRing, X } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "../../../shared/components/Button";
import { IconButton } from "../../../shared/components/IconButton";
import { toolbarClass } from "../../../shared/lib/ui";
import { useWorkspace } from "../../../shared/lib/workspaceStore";
import type { Task } from "../../../shared/types/api";
import { useIsDesktop } from "../../health";
import { useTaskUpdate } from "../hooks/useTasks";
import { useToday } from "../hooks/useToday";
import { TaskRow } from "./TaskRow";

type Props = { projectName: (projectId: string) => string; menu?: ReactNode };

const canAskForNotifications = () =>
  typeof Notification !== "undefined" && Notification.permission === "default";

/** Due tasks and reminders across every project. */
export function TodayView({ projectName, menu }: Props) {
  const today = useToday();
  const update = useTaskUpdate();
  const show = useWorkspace((state) => state.show);
  const isDesktop = useIsDesktop();
  const data = today.data;
  const isEmpty = data && Object.values(data).every((tasks: Task[]) => tasks.length === 0);

  const section = (title: string, tasks: Task[] | undefined) =>
    tasks && tasks.length > 0 ? (
      <section className="flex flex-col gap-1">
        <h2 className="px-3 text-xs font-medium text-fg-subtle">{title}</h2>
        <ul className="stagger flex flex-col gap-0.5">
          {tasks.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              onDone={(done) => update(task.id, { done })}
              aside={
                <button
                  type="button"
                  className="underline-offset-2 hover:text-fg hover:underline"
                  onClick={() => show({ kind: "project", projectId: task.project_id })}
                >
                  {projectName(task.project_id)}
                </button>
              }
            />
          ))}
        </ul>
      </section>
    ) : null;

  return (
    <div className="flex h-full flex-col">
      <div className={toolbarClass}>
        {menu}
        <h1 className="text-sm font-semibold">Today</h1>
        <span className="text-xs text-fg-subtle">
          {new Date().toLocaleDateString(undefined, {
            weekday: "long",
            day: "numeric",
            month: "long",
          })}
        </span>
        <IconButton
          icon={X}
          label="Back to the chat"
          size="sm"
          className="-mr-1.5 ml-auto"
          onClick={() => show({ kind: "chat" })}
        />
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-6">
        {isDesktop === false && canAskForNotifications() && (
          <div className="flex items-center gap-3 rounded-xl border border-border p-3 text-sm">
            <BellRing className="size-4 shrink-0 text-fg-muted" aria-hidden="true" />
            <span className="flex-1 text-fg-muted">
              Reminders show in this page while it is open. Allow notifications to see them in
              Windows too.
            </span>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => void Notification.requestPermission()}
            >
              Allow notifications
            </Button>
          </div>
        )}
        {today.error && <p className="text-sm text-danger">{today.error.message}</p>}
        {section("Missed reminders", data?.missed_reminders)}
        {section("Overdue", data?.overdue)}
        {section("Due today", data?.due_today)}
        {section("Reminders in the next 7 days", data?.upcoming_reminders)}
        {isEmpty && (
          <p className="m-auto max-w-xs text-center text-sm text-fg-subtle">
            Nothing due. Add tasks with a due date or a reminder in a folder's Notes and tasks.
          </p>
        )}
      </div>
    </div>
  );
}
