import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { Reminder } from "../../../shared/types/api";
import { useIsDesktop } from "../../health";
import { dueReminders, reminderShown } from "../api";
import { plannerKeys } from "../queryKeys";

const POLL_MS = 20_000;

/** A Windows notification from the browser, when the user allowed them. */
function notify(reminder: Reminder) {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  const title = reminder.missed ? "Missed reminder" : "Reminder";
  new Notification(title, { body: reminder.title, tag: reminder.task_id });
}

/**
 * Website mode: asks for due reminders while the page is open, shows them (in the page and as
 * a browser notification) and marks them shown. The desktop app does this from the tray.
 */
export function useReminderAlerts() {
  const isDesktop = useIsDesktop();
  const queryClient = useQueryClient();
  const [alerts, setAlerts] = useState<Reminder[]>([]);
  const due = useQuery({
    queryKey: ["planner", "due"],
    queryFn: dueReminders,
    refetchInterval: POLL_MS,
    enabled: isDesktop === false,
  });

  useEffect(() => {
    const fresh = due.data ?? [];
    if (fresh.length === 0) return;
    for (const reminder of fresh) {
      notify(reminder);
      void reminderShown(reminder.task_id);
    }
    setAlerts((shown) => [
      ...shown,
      ...fresh.filter((r) => !shown.some((s) => s.task_id === r.task_id)),
    ]);
    void queryClient.invalidateQueries({ queryKey: plannerKeys.all });
  }, [due.data, queryClient]);

  return {
    alerts,
    dismiss: (taskId: string) => setAlerts((shown) => shown.filter((r) => r.task_id !== taskId)),
  };
}
