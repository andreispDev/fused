import { Bell, X } from "lucide-react";
import { Button } from "../../../shared/components/Button";
import { IconButton } from "../../../shared/components/IconButton";
import { useWorkspace } from "../../../shared/lib/workspaceStore";
import { formatWhen } from "../dates";
import { useReminderAlerts } from "../hooks/useReminderAlerts";

/** Website mode: reminders that came while the page is open, in the bottom-right corner. */
export function ReminderAlerts() {
  const { alerts, dismiss } = useReminderAlerts();
  const show = useWorkspace((state) => state.show);
  if (alerts.length === 0) return null;
  return (
    <ul aria-label="Reminders" className="fixed right-4 bottom-4 z-40 flex w-80 flex-col gap-2">
      {alerts.map((alert) => (
        <li
          key={alert.task_id}
          role="status"
          className="dialog-content flex gap-3 rounded-xl border border-border bg-elevated p-3 shadow-window"
        >
          <Bell className="mt-0.5 size-4 shrink-0 text-fg-muted" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="text-xs text-fg-subtle">
              {alert.missed ? "Missed reminder · " : "Reminder · "}
              {formatWhen(alert.remind_at)}
            </p>
            <p className="text-sm font-medium">{alert.title}</p>
            <Button
              size="sm"
              variant="secondary"
              className="mt-2"
              onClick={() => {
                show({ kind: "project", projectId: alert.project_id });
                dismiss(alert.task_id);
              }}
            >
              Open tasks
            </Button>
          </div>
          <IconButton icon={X} label="Dismiss" size="sm" onClick={() => dismiss(alert.task_id)} />
        </li>
      ))}
    </ul>
  );
}
