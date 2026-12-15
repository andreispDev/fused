import type { ReactNode } from "react";

type Tone = "info" | "warning" | "error";
type Props = { tone: Tone; children: ReactNode };

const TONE_CLASSES: Record<Tone, string> = {
  info: "bg-sky-50 text-sky-900 border-sky-200",
  warning: "bg-amber-50 text-amber-900 border-amber-200",
  error: "bg-red-50 text-red-900 border-red-200",
};

/** A full-width message strip. */
export function Banner({ tone, children }: Props) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`border-b px-4 py-2 text-sm ${TONE_CLASSES[tone]}`}
    >
      {children}
    </div>
  );
}
