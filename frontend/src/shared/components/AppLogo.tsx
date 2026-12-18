import { cn } from "../lib/cn";

/** The app's mark on its tile: two tracks merging into one line (an F), each ending in a node. */
export function AppLogo({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "grid size-6 shrink-0 place-items-center rounded-md bg-primary text-primary-fg",
        className,
      )}
      aria-hidden="true"
    >
      <Mark />
    </span>
  );
}

function Mark() {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4"
    >
      <path d="M46 11 H36 C26 11 19 18 19 28 V50" />
      <path d="M41 31 H37 C28 31 21 36 19 47" />
      <g fill="currentColor" stroke="none">
        <circle cx="50" cy="11" r="6.5" />
        <circle cx="45" cy="31" r="6.5" />
        <circle cx="19" cy="54" r="6.5" />
      </g>
    </svg>
  );
}
