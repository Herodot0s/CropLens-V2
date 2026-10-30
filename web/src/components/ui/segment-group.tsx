"use client";

import * as React from "react";
import { SegmentGroup as ArkSegmentGroup } from "@ark-ui/react";
import { cn } from "@/lib/utils";

export type SegmentGroupRootProps = ArkSegmentGroup.RootProps;
export type SegmentGroupItemProps = ArkSegmentGroup.ItemProps;
export type SegmentGroupItemTextProps = ArkSegmentGroup.ItemTextProps;
export type SegmentGroupItemControlProps = ArkSegmentGroup.ItemControlProps;
export type SegmentGroupIndicatorProps = ArkSegmentGroup.IndicatorProps;
export type SegmentGroupLabelProps = ArkSegmentGroup.LabelProps;

const SegmentGroupRoot = React.forwardRef<HTMLDivElement, SegmentGroupRootProps>(
  ({ className, ...props }, ref) => (
    <ArkSegmentGroup.Root
      ref={ref}
      className={cn(
        "relative inline-flex items-center rounded-lg bg-secondary/80 p-1 border border-border/60 text-muted-foreground",
        "data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch",
        className
      )}
      {...props}
    />
  )
);
SegmentGroupRoot.displayName = "SegmentGroupRoot";

const SegmentGroupItem = React.forwardRef<HTMLLabelElement, SegmentGroupItemProps>(
  ({ className, children, ...props }, ref) => (
    <ArkSegmentGroup.Item
      ref={ref}
      className={cn(
        "relative inline-flex items-center justify-center whitespace-nowrap rounded-md px-3 py-2 text-sm font-semibold transition-all cursor-pointer min-h-[44px] sm:min-h-[48px]",
        "text-muted-foreground hover:text-foreground",
        "focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2",
        "data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
        "data-[state=checked]:bg-background data-[state=checked]:text-foreground data-[state=checked]:shadow-sm data-[state=checked]:font-bold",
        "data-[state=checked]:border data-[state=checked]:border-border/60",
        className
      )}
      {...props}
    >
      <ArkSegmentGroup.ItemHiddenInput />
      {children}
    </ArkSegmentGroup.Item>
  )
);
SegmentGroupItem.displayName = "SegmentGroupItem";

const SegmentGroupItemText = React.forwardRef<HTMLSpanElement, SegmentGroupItemTextProps>(
  ({ className, ...props }, ref) => (
    <ArkSegmentGroup.ItemText
      ref={ref}
      className={cn("select-none text-sm font-medium z-10", className)}
      {...props}
    />
  )
);
SegmentGroupItemText.displayName = "SegmentGroupItemText";

const SegmentGroupItemControl = React.forwardRef<HTMLDivElement, SegmentGroupItemControlProps>(
  ({ className, ...props }, ref) => (
    <ArkSegmentGroup.ItemControl
      ref={ref}
      className={cn("hidden", className)}
      {...props}
    />
  )
);
SegmentGroupItemControl.displayName = "SegmentGroupItemControl";

const SegmentGroupIndicator = React.forwardRef<HTMLDivElement, SegmentGroupIndicatorProps>(
  ({ className, ...props }, ref) => (
    <ArkSegmentGroup.Indicator
      ref={ref}
      className={cn(
        "absolute rounded-md bg-background shadow-sm transition-all border border-border/60",
        className
      )}
      {...props}
    />
  )
);
SegmentGroupIndicator.displayName = "SegmentGroupIndicator";

const SegmentGroupLabel = React.forwardRef<HTMLLabelElement, SegmentGroupLabelProps>(
  ({ className, ...props }, ref) => (
    <ArkSegmentGroup.Label
      ref={ref}
      className={cn("text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1 block", className)}
      {...props}
    />
  )
);
SegmentGroupLabel.displayName = "SegmentGroupLabel";

const SegmentGroup = Object.assign(SegmentGroupRoot, {
  Root: SegmentGroupRoot,
  Item: SegmentGroupItem,
  ItemText: SegmentGroupItemText,
  ItemControl: SegmentGroupItemControl,
  Indicator: SegmentGroupIndicator,
  Label: SegmentGroupLabel,
  Context: ArkSegmentGroup.Context,
  ItemContext: ArkSegmentGroup.ItemContext,
});

export {
  SegmentGroup,
  SegmentGroupRoot,
  SegmentGroupItem,
  SegmentGroupItemText,
  SegmentGroupItemControl,
  SegmentGroupIndicator,
  SegmentGroupLabel,
};
