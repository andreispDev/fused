const UNITS = ["B", "KB", "MB", "GB", "TB"];
const STEP = 1024;

/** 3221225472 → "3.0 GB". */
export function formatBytes(bytes: number): string {
  let value = bytes;
  let unit = 0;
  while (value >= STEP && unit < UNITS.length - 1) {
    value /= STEP;
    unit += 1;
  }
  return `${value.toFixed(unit === 0 ? 0 : 1)} ${UNITS[unit]}`;
}

/** 12345 → "12,345" in the reader's own number style. */
export function formatCount(value: number): string {
  return new Intl.NumberFormat().format(value);
}

/** "2026-12-16" → "Wed 16 Dec" (the day is a local date, so no timezone shift). */
export function formatDay(day: string): string {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year ?? 0, (month ?? 1) - 1, date ?? 1).toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

/** used/total as a whole percent, 0 when total is 0. */
export function percentOf(used: number, total: number): number {
  return total > 0 ? Math.round((used / total) * 100) : 0;
}

export type Load = "normal" | "high" | "critical";

const HIGH_PERCENT = 85;
const CRITICAL_PERCENT = 95;

/** How worried to be about a meter's value. */
export function loadOf(percent: number): Load {
  if (percent >= CRITICAL_PERCENT) return "critical";
  if (percent >= HIGH_PERCENT) return "high";
  return "normal";
}
