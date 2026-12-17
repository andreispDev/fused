/** Dates as the user sees them: their own day and clock, from the backend's UTC times. */

const pad = (n: number) => String(n).padStart(2, "0");

/** "2026-12-18" for the user's local day. */
export function localDate(when = new Date()): string {
  return `${when.getFullYear()}-${pad(when.getMonth() + 1)}-${pad(when.getDate())}`;
}

/** UTC ISO time -> the value of a <input type="datetime-local"> ("2026-12-18T09:00"). */
export function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const when = new Date(iso);
  return `${localDate(when)}T${pad(when.getHours())}:${pad(when.getMinutes())}`;
}

/** A <input type="datetime-local"> value -> an ISO time with the user's time zone, or null. */
export function fromLocalInput(value: string): string | null {
  return value ? new Date(value).toISOString() : null;
}

/** "Fri 18 Dec, 9:00 AM" */
export function formatWhen(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** "Fri 18 Dec" for a "2026-12-18" due date. */
export function formatDay(day: string): string {
  return new Date(`${day}T00:00`).toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}
