"use client";

import * as React from "react";
import { Tooltip as ArkTooltip } from "@ark-ui/react";
import { cn } from "@/lib/utils";

export type TooltipRootProps = ArkTooltip.RootProps;
export type TooltipTriggerProps = ArkTooltip.TriggerProps;
export type TooltipPositionerProps = ArkTooltip.PositionerProps;
export type TooltipContentProps = ArkTooltip.ContentProps;
export type TooltipArrowProps = ArkTooltip.ArrowProps;
export type TooltipArrowTipProps = ArkTooltip.ArrowTipProps;

const TooltipRoot: React.FC<TooltipRootProps> = (props) => (
  <ArkTooltip.Root {...props} />
);
TooltipRoot.displayName = "TooltipRoot";

const TooltipTrigger = React.forwardRef<HTMLButtonElement, TooltipTriggerProps>(
  ({ className, ...props }, ref) => (
    <ArkTooltip.Trigger ref={ref} className={className} {...props} />
  )
);
TooltipTrigger.displayName = "TooltipTrigger";

const TooltipPositioner = React.forwardRef<HTMLDivElement, TooltipPositionerProps>(
  ({ className, ...props }, ref) => (
    <ArkTooltip.Positioner
      ref={ref}
      className={cn("z-50", className)}
      {...props}
    />
  )
);
TooltipPositioner.displayName = "TooltipPositioner";

const TooltipContent = React.forwardRef<HTMLDivElement, TooltipContentProps>(
  ({ className, ...props }, ref) => (
    <ArkTooltip.Content
      ref={ref}
      className={cn(
        "z-50 overflow-hidden rounded-md border border-border bg-popover px-3 py-1.5 text-xs text-popover-foreground shadow-none",
        "data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
        "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
        className
      )}
      {...props}
    />
  )
);
TooltipContent.displayName = "TooltipContent";

const TooltipArrow = React.forwardRef<HTMLDivElement, TooltipArrowProps>(
  ({ className, children, ...props }, ref) => (
    <ArkTooltip.Arrow
      ref={ref}
      className={cn("[--arrow-size:8px] [--arrow-background:hsl(var(--popover))]", className)}
      {...props}
    >
      {children || <ArkTooltip.ArrowTip className="border-t border-l border-border" />}
    </ArkTooltip.Arrow>
  )
);
TooltipArrow.displayName = "TooltipArrow";

const TooltipArrowTip = React.forwardRef<HTMLDivElement, TooltipArrowTipProps>(
  ({ className, ...props }, ref) => (
    <ArkTooltip.ArrowTip
      ref={ref}
      className={cn("border-t border-l border-border", className)}
      {...props}
    />
  )
);
TooltipArrowTip.displayName = "TooltipArrowTip";

const Tooltip = Object.assign(TooltipRoot, {
  Root: TooltipRoot,
  Trigger: TooltipTrigger,
  Positioner: TooltipPositioner,
  Content: TooltipContent,
  Arrow: TooltipArrow,
  ArrowTip: TooltipArrowTip,
  Context: ArkTooltip.Context,
});

export {
  Tooltip,
  TooltipRoot,
  TooltipTrigger,
  TooltipPositioner,
  TooltipContent,
  TooltipArrow,
  TooltipArrowTip,
};
