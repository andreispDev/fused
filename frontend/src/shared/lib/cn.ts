import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Our own text sizes (index.css @theme), so tailwind-merge doesn't take them for text colors.
const merge = extendTailwindMerge({
  extend: { classGroups: { "font-size": [{ text: ["chip", "body"] }] } },
});

/** Join class names (conditional ones too); a later Tailwind class wins over an earlier one. */
export function cn(...classes: ClassValue[]): string {
  return merge(clsx(classes));
}
