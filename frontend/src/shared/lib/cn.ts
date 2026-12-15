/** Join class names, skipping false/null/undefined (for conditional classes). */
export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}
