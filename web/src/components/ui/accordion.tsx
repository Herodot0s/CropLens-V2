"use client";

import * as React from "react";
import { Accordion as ArkAccordion } from "@ark-ui/react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export type AccordionRootProps = ArkAccordion.RootProps;
export type AccordionItemProps = ArkAccordion.ItemProps;
export type AccordionItemTriggerProps = ArkAccordion.ItemTriggerProps;
export type AccordionItemContentProps = ArkAccordion.ItemContentProps;
export type AccordionItemIndicatorProps = ArkAccordion.ItemIndicatorProps;

const AccordionRoot = React.forwardRef<HTMLDivElement, AccordionRootProps>(
  ({ className, ...props }, ref) => (
    <ArkAccordion.Root
      ref={ref}
      className={cn("w-full divide-y divide-border rounded-lg border border-border bg-card", className)}
      {...props}
    />
  )
);
AccordionRoot.displayName = "AccordionRoot";

const AccordionItem = React.forwardRef<HTMLDivElement, AccordionItemProps>(
  ({ className, ...props }, ref) => (
    <ArkAccordion.Item
      ref={ref}
      className={cn("overflow-hidden first:rounded-t-lg last:rounded-b-lg", className)}
      {...props}
    />
  )
);
AccordionItem.displayName = "AccordionItem";

const AccordionItemTrigger = React.forwardRef<HTMLButtonElement, AccordionItemTriggerProps>(
  ({ className, children, ...props }, ref) => (
    <ArkAccordion.ItemTrigger
      ref={ref}
      className={cn(
        "flex w-full items-center justify-between px-4 py-3.5 text-sm font-semibold text-foreground transition-all hover:bg-secondary/50",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        "disabled:pointer-events-none disabled:opacity-50",
        "data-[state=open]:bg-secondary/30",
        className
      )}
      {...props}
    >
      {children}
    </ArkAccordion.ItemTrigger>
  )
);
AccordionItemTrigger.displayName = "AccordionItemTrigger";

const AccordionItemContent = React.forwardRef<HTMLDivElement, AccordionItemContentProps>(
  ({ className, ...props }, ref) => (
    <ArkAccordion.ItemContent
      ref={ref}
      className={cn(
        "overflow-hidden px-4 pb-4 pt-1 text-sm text-muted-foreground",
        "data-[state=open]:animate-accordion-down data-[state=closed]:animate-accordion-up",
        className
      )}
      {...props}
    />
  )
);
AccordionItemContent.displayName = "AccordionItemContent";

const AccordionItemIndicator = React.forwardRef<HTMLDivElement, AccordionItemIndicatorProps>(
  ({ className, children, ...props }, ref) => (
    <ArkAccordion.ItemIndicator
      ref={ref}
      className={cn("transition-transform duration-200 data-[state=open]:rotate-180", className)}
      {...props}
    >
      {children || <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
    </ArkAccordion.ItemIndicator>
  )
);
AccordionItemIndicator.displayName = "AccordionItemIndicator";

const Accordion = Object.assign(AccordionRoot, {
  Root: AccordionRoot,
  Item: AccordionItem,
  ItemTrigger: AccordionItemTrigger,
  ItemContent: AccordionItemContent,
  ItemIndicator: AccordionItemIndicator,
  Context: ArkAccordion.Context,
  ItemContext: ArkAccordion.ItemContext,
});

export {
  Accordion,
  AccordionRoot,
  AccordionItem,
  AccordionItemTrigger,
  AccordionItemContent,
  AccordionItemIndicator,
};
