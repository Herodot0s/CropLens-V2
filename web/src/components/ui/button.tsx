import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-xs text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]",
  {
    variants: {
      variant: {
        // Primary: Action Charcoal (bg-primary / #2a2e2a, text-on-primary / #ffffff, hover:bg-primary-pressed / #3e443e)
        default: "bg-[#2a2e2a] text-on-primary hover:bg-primary-pressed",
        primary: "bg-[#2a2e2a] text-on-primary hover:bg-primary-pressed",
        // Secondary: transparent fill, border border-ink text-ink hover:bg-canvas-tint
        secondary: "border border-ink bg-transparent text-ink hover:bg-canvas-tint",
        // Tertiary: 8% ink wash (text-ink hover:bg-ink/10)
        tertiary: "bg-transparent text-ink hover:bg-ink/10",
        // Inverse: bg-canvas text-ink hover:bg-canvas-soft
        inverse: "bg-canvas text-ink hover:bg-canvas-soft",
        // Outline: border border-hairline bg-canvas text-ink
        outline: "border border-hairline bg-canvas text-ink hover:bg-canvas-soft",
        // Destructive: bg-error text-white
        destructive: "bg-error text-white hover:opacity-90",
        // Compatibility aliases for legacy call sites
        ghost: "bg-transparent text-ink hover:bg-ink/10",
        link: "text-link underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2 rounded-xs",
        sm: "h-8 px-3 text-xs rounded-xs",
        lg: "h-12 px-8 text-base rounded-xs",
        icon: "h-10 w-10 rounded-xs",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
