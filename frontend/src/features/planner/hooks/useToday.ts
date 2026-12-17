import { useQuery } from "@tanstack/react-query";
import { getToday } from "../api";
import { localDate } from "../dates";
import { plannerKeys } from "../queryKeys";

const REFRESH_MS = 60_000;

/** Overdue and due tasks, upcoming and missed reminders, for the user's today. */
export function useToday() {
  return useQuery({
    queryKey: plannerKeys.today,
    queryFn: () => getToday(localDate()),
    refetchInterval: REFRESH_MS,
  });
}
