"use client";

import * as React from "react";
import { Progress as ArkProgress } from "@ark-ui/react";
import { cn } from "@/lib/utils";

export type ProgressRootProps = ArkProgress.RootProps;
export type ProgressTrackProps = ArkProgress.TrackProps;
export type ProgressRangeProps = ArkProgress.RangeProps;
export type ProgressLabelProps = ArkProgress.LabelProps;
export type ProgressValueTextProps = ArkProgress.ValueTextProps;

export interface ProgressProps extends ArkProgress.RootProps {
  indicatorColor?: string;
}

const ProgressRoot = React.forwardRef<HTMLDivElement, ProgressRootProps>(
  ({ className, ...props }, ref) => (
    <ArkProgress.Root
      ref={ref}
      className={cn("relative w-full overflow-hidden rounded-full bg-secondary", className)}
      {...props}
    />
  )
);
ProgressRoot.displayName = "ProgressRoot";

const ProgressTrack = React.forwardRef<HTMLDivElement, ProgressTrackProps>(
  ({ className, ...props }, ref) => (
    <ArkProgress.Track
      ref={ref}
      className={cn("h-full w-full bg-secondary overflow-hidden rounded-full", className)}
      {...props}
    />
  )
);
ProgressTrack.displayName = "ProgressTrack";

const ProgressRange = React.forwardRef<HTMLDivElement, ProgressRangeProps>(
  ({ className, ...props }, ref) => (
    <ArkProgress.Range
      ref={ref}
      className={cn("h-full transition-all duration-500 ease-out bg-primary rounded-full", className)}
      {...props}
    />
  )
);
ProgressRange.displayName = "ProgressRange";

const ProgressLabel = React.forwardRef<HTMLLabelElement, ProgressLabelProps>(
  ({ className, ...props }, ref) => (
    <ArkProgress.Label
      ref={ref}
      className={cn("text-xs font-semibold text-muted-foreground", className)}
      {...props}
    />
  )
);
ProgressLabel.displayName = "ProgressLabel";

const ProgressValueText = React.forwardRef<HTMLSpanElement, ProgressValueTextProps>(
  ({ className, ...props }, ref) => (
    <ArkProgress.ValueText
      ref={ref}
      className={cn("text-xs font-bold text-foreground tabular-nums", className)}
      {...props}
    />
  )
);
ProgressValueText.displayName = "ProgressValueText";

/**
 * Ark UI Progress wrapper with backwards compatibility for existing scan/admin/history pages.
 * Supports both standalone single-tag usage (<Progress value={75} indicatorColor="bg-primary" />)
 * and compound subcomponent usage (<Progress><Progress.Track><Progress.Range /></Progress.Track></Progress>).
 */
const ProgressBase = React.forwardRef<HTMLDivElement, ProgressProps>(
  ({ className, value = 0, indicatorColor, children, ...props }, ref) => {
    return (
      <ArkProgress.Root
        ref={ref}
        value={value}
        className={cn("relative h-2.5 w-full overflow-hidden rounded-full bg-secondary", className)}
        {...props}
      >
        {children || (
          <ArkProgress.Track className="h-full w-full bg-secondary">
            <ArkProgress.Range
              className={cn("h-full transition-all duration-500 ease-out bg-primary rounded-full", indicatorColor)}
            />
          </ArkProgress.Track>
        )}
      </ArkProgress.Root>
    );
  }
);
ProgressBase.displayName = "Progress";

const Progress = Object.assign(ProgressBase, {
  Root: ProgressRoot,
  Track: ProgressTrack,
  Range: ProgressRange,
  Label: ProgressLabel,
  ValueText: ProgressValueText,
  Context: ArkProgress.Context,
});

export {
  Progress,
  ProgressRoot,
  ProgressTrack,
  ProgressRange,
  ProgressLabel,
  ProgressValueText,
};
