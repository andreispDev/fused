// The demo's dates are relative to today, so tasks are never months overdue.
const DAY_MS = 86_400_000;

/** An ISO time `days` from today at `hour` o'clock (visitor's time zone). */
export function at(days: number, hour = 9): string {
  const date = new Date(Date.now() + days * DAY_MS);
  date.setHours(hour, 0, 0, 0);
  return date.toISOString();
}

/** The local date `days` from today, as "2026-12-18". */
export function dateOf(days: number): string {
  const date = new Date(Date.now() + days * DAY_MS);
  const two = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

let count = 0;
/** A new id for something the visitor makes. */
export const newId = () => `demo-${++count}`;
