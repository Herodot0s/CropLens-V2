import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-xs border border-hairline px-2 py-0.5 text-xs font-mono font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-focus",
  {
    variants: {
      variant: {
        default: "border-hairline bg-canvas text-ink",
        secondary: "border-hairline bg-canvas-soft text-ink",
        destructive: "border-hairline bg-canvas text-error",
        outline: "border-hairline bg-canvas text-ink",
        success: "border-hairline bg-canvas text-link",
        warning: "border-hairline bg-canvas text-amber-800 dark:text-amber-400",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
