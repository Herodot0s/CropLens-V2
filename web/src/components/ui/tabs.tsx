"use client";

import * as React from "react";
import { Tabs as ArkTabs } from "@ark-ui/react";
import { cn } from "@/lib/utils";

export type TabsRootProps = ArkTabs.RootProps;
export type TabsListProps = ArkTabs.ListProps;
export type TabsTriggerProps = ArkTabs.TriggerProps;
export type TabsContentProps = ArkTabs.ContentProps;
export type TabsIndicatorProps = ArkTabs.IndicatorProps;

const TabsRoot = React.forwardRef<HTMLDivElement, TabsRootProps>(
  ({ className, ...props }, ref) => (
    <ArkTabs.Root
      ref={ref}
      className={cn("flex w-full flex-col", className)}
      {...props}
    />
  )
);
TabsRoot.displayName = "TabsRoot";

const TabsList = React.forwardRef<HTMLDivElement, TabsListProps>(
  ({ className, ...props }, ref) => (
    <ArkTabs.List
      ref={ref}
      className={cn(
        "relative inline-flex items-center justify-start rounded-lg bg-secondary/80 p-1 text-muted-foreground border border-border/60",
        "data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch",
        className
      )}
      {...props}
    />
  )
);
TabsList.displayName = "TabsList";

const TabsTrigger = React.forwardRef<HTMLButtonElement, TabsTriggerProps>(
  ({ className, ...props }, ref) => (
    <ArkTabs.Trigger
      ref={ref}
      className={cn(
        "inline-flex items-center justify-center whitespace-nowrap rounded-md px-3.5 py-1.5 text-sm font-semibold transition-all min-h-[40px]",
        "text-muted-foreground hover:text-foreground hover:bg-background/40",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        "disabled:pointer-events-none disabled:opacity-50 data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
        "data-[selected]:bg-background data-[selected]:text-foreground data-[selected]:shadow-none data-[selected]:font-bold",
        "data-[selected]:border data-[selected]:border-border/60",
        className
      )}
      {...props}
    />
  )
);
TabsTrigger.displayName = "TabsTrigger";

const TabsContent = React.forwardRef<HTMLDivElement, TabsContentProps>(
  ({ className, ...props }, ref) => (
    <ArkTabs.Content
      ref={ref}
      className={cn(
        "mt-2 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        "data-[state=open]:animate-in data-[state=open]:fade-in-50",
        className
      )}
      {...props}
    />
  )
);
TabsContent.displayName = "TabsContent";

const TabsIndicator = React.forwardRef<HTMLDivElement, TabsIndicatorProps>(
  ({ className, ...props }, ref) => (
    <ArkTabs.Indicator
      ref={ref}
      className={cn(
        "absolute transition-all duration-200 ease-out",
        "bottom-0 h-0.5 bg-primary rounded-full",
        className
      )}
      {...props}
    />
  )
);
TabsIndicator.displayName = "TabsIndicator";

const Tabs = Object.assign(TabsRoot, {
  Root: TabsRoot,
  List: TabsList,
  Trigger: TabsTrigger,
  Content: TabsContent,
  Indicator: TabsIndicator,
  Context: ArkTabs.Context,
});

export {
  Tabs,
  TabsRoot,
  TabsList,
  TabsTrigger,
  TabsContent,
  TabsIndicator,
};
