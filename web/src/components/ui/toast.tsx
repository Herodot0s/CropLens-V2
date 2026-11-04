"use client";

import * as React from "react";
import {
  Toast as ArkToast,
  Toaster as ArkToaster,
  createToaster,
} from "@ark-ui/react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export { createToaster };

export const toaster = createToaster({
  placement: "bottom-end",
  gap: 16,
  overlap: true,
});

export type ToastRootProps = ArkToast.RootProps;
export type ToastTitleProps = ArkToast.TitleProps;
export type ToastDescriptionProps = ArkToast.DescriptionProps;
export type ToastCloseTriggerProps = ArkToast.CloseTriggerProps;
export type ToastActionTriggerProps = ArkToast.ActionTriggerProps;

export interface ToasterProps
  extends Omit<React.ComponentPropsWithoutRef<typeof ArkToaster>, "children" | "toaster"> {
  toaster?: any;
  children?: (toast: any) => React.ReactNode;
}

const ToastRoot = React.forwardRef<HTMLDivElement, ToastRootProps>(
  ({ className, ...props }, ref) => (
    <ArkToast.Root
      ref={ref}
      className={cn(
        "relative flex w-full items-center justify-between space-x-4 overflow-hidden rounded-md border border-hairline bg-canvas p-4 shadow-none transition-all",
        "pointer-events-auto",
        "data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom data-[state=open]:fade-in-0",
        "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:slide-out-to-right",
        className
      )}
      {...props}
    />
  )
);
ToastRoot.displayName = "ToastRoot";

const ToastTitle = React.forwardRef<HTMLHeadingElement, ToastTitleProps>(
  ({ className, ...props }, ref) => (
    <ArkToast.Title
      ref={ref}
      className={cn("text-sm font-bold text-foreground leading-tight", className)}
      {...props}
    />
  )
);
ToastTitle.displayName = "ToastTitle";

const ToastDescription = React.forwardRef<HTMLParagraphElement, ToastDescriptionProps>(
  ({ className, ...props }, ref) => (
    <ArkToast.Description
      ref={ref}
      className={cn("text-xs text-muted-foreground mt-0.5", className)}
      {...props}
    />
  )
);
ToastDescription.displayName = "ToastDescription";

const ToastCloseTrigger = React.forwardRef<HTMLButtonElement, ToastCloseTriggerProps>(
  ({ className, children, ...props }, ref) => (
    <ArkToast.CloseTrigger
      ref={ref}
      className={cn(
        "absolute right-2 top-2 rounded-md p-1 text-muted-foreground hover:text-foreground",
        "hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors",
        className
      )}
      {...props}
    >
      {children || <X className="h-3.5 w-3.5" />}
      <span className="sr-only">Close</span>
    </ArkToast.CloseTrigger>
  )
);
ToastCloseTrigger.displayName = "ToastCloseTrigger";

const ToastActionTrigger = React.forwardRef<HTMLButtonElement, ToastActionTriggerProps>(
  ({ className, ...props }, ref) => (
    <ArkToast.ActionTrigger
      ref={ref}
      className={cn(
        "inline-flex h-8 shrink-0 items-center justify-center rounded-md border border-border bg-transparent px-3 text-xs font-semibold text-foreground hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 transition-colors",
        className
      )}
      {...props}
    />
  )
);
ToastActionTrigger.displayName = "ToastActionTrigger";

const Toaster = React.forwardRef<HTMLDivElement, ToasterProps>(
  ({ children, className, toaster: toasterProp, ...props }, ref) => {
    const activeToaster = toasterProp || toaster;
    return (
      <ArkToaster
        ref={ref}
        toaster={activeToaster}
        className={cn("z-[100]", className)}
        {...props}
      >
        {children ||
          ((toast) => (
            <ToastRoot key={toast.id} className="w-full sm:w-auto min-w-[280px]">
              <div className="flex flex-col gap-1 pr-6">
                {toast.title && <ToastTitle>{toast.title}</ToastTitle>}
                {toast.description && (
                  <ToastDescription>{toast.description}</ToastDescription>
                )}
              </div>
              <ToastCloseTrigger />
            </ToastRoot>
          ))}
      </ArkToaster>
    );
  }
);
Toaster.displayName = "Toaster";

const Toast = Object.assign(ToastRoot, {
  Root: ToastRoot,
  Title: ToastTitle,
  Description: ToastDescription,
  CloseTrigger: ToastCloseTrigger,
  ActionTrigger: ToastActionTrigger,
  Context: ArkToast.Context,
});

export {
  Toast,
  ToastRoot,
  ToastTitle,
  ToastDescription,
  ToastCloseTrigger,
  ToastActionTrigger,
  Toaster,
};
