"use client";

import * as React from "react";
import { Menu as ArkMenu } from "@ark-ui/react/menu";
import { cn } from "@/lib/utils";

export const MenuRoot = ArkMenu.Root;
export const MenuContext = ArkMenu.Context;
export const MenuTrigger = ArkMenu.Trigger;
export const MenuPositioner = ArkMenu.Positioner;
export const MenuItemGroup = ArkMenu.ItemGroup;
export const MenuItemGroupLabel = ArkMenu.ItemGroupLabel;
export const MenuSeparator = ArkMenu.Separator;

export interface MenuContentProps extends ArkMenu.ContentProps {
  className?: string;
  children: React.ReactNode;
}

export const MenuContent = React.forwardRef<HTMLDivElement, MenuContentProps>(
  ({ className, children, ...props }, ref) => (
    <ArkMenu.Content
      ref={ref}
      className={cn(
        "z-50 min-w-[12rem] overflow-hidden rounded-xl border border-stone-200 bg-white p-1.5 text-stone-900 shadow-lg dark:border-stone-800 dark:bg-stone-900 dark:text-stone-100",
        "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
        className
      )}
      {...props}
    >
      {children}
    </ArkMenu.Content>
  )
);
MenuContent.displayName = "MenuContent";

export interface MenuItemProps extends ArkMenu.ItemProps {
  className?: string;
  children: React.ReactNode;
}

export const MenuItem = React.forwardRef<HTMLDivElement, MenuItemProps>(
  ({ className, children, ...props }, ref) => (
    <ArkMenu.Item
      ref={ref}
      className={cn(
        "relative flex cursor-pointer select-none items-center gap-2 rounded-lg px-3 py-2 text-sm outline-none transition-colors",
        "hover:bg-emerald-50 hover:text-emerald-900 focus:bg-emerald-50 focus:text-emerald-900 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-100 dark:focus:bg-emerald-950/40 dark:focus:text-emerald-100",
        "data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
        "field-touch-target min-h-[44px]",
        className
      )}
      {...props}
    >
      {children}
    </ArkMenu.Item>
  )
);
MenuItem.displayName = "MenuItem";

export const Menu = {
  Root: MenuRoot,
  Trigger: MenuTrigger,
  Positioner: MenuPositioner,
  Content: MenuContent,
  Item: MenuItem,
  ItemGroup: MenuItemGroup,
  ItemGroupLabel: MenuItemGroupLabel,
  Separator: MenuSeparator,
  Context: MenuContext,
};
