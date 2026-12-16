import { cva, type VariantProps } from "class-variance-authority";
import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "../lib/cn";

/** shadcn/ui-style button classes: one height (32px), one corner (8px), one text size. */
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg text-chip font-medium select-none transition-[color,background-color,border-color,box-shadow,scale] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-fg shadow-xs hover:bg-primary/85",
        secondary:
          "border border-border bg-elevated text-fg shadow-xs hover:border-border-strong hover:bg-muted",
        danger: "bg-danger text-danger-fg shadow-xs hover:bg-danger/90",
        ghost: "text-fg-muted hover:bg-muted hover:text-fg",
      },
      size: { md: "h-8 px-3", sm: "h-8 px-2.5", icon: "size-8" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

type Props = ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants>;

/** The one labelled button of the app. */
export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant, size, type = "button", className, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
});
