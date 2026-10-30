"use client";

import * as React from "react";
import { Dialog as ArkDialog } from "@ark-ui/react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export type DialogRootProps = ArkDialog.RootProps;
export type DialogTriggerProps = ArkDialog.TriggerProps;
export type DialogBackdropProps = ArkDialog.BackdropProps;
export type DialogPositionerProps = ArkDialog.PositionerProps;
export type DialogContentProps = ArkDialog.ContentProps;
export type DialogTitleProps = ArkDialog.TitleProps;
export type DialogDescriptionProps = ArkDialog.DescriptionProps;
export type DialogCloseTriggerProps = ArkDialog.CloseTriggerProps;

const DialogRoot: React.FC<DialogRootProps> = (props) => (
  <ArkDialog.Root {...props} />
);
DialogRoot.displayName = "DialogRoot";

const DialogTrigger = React.forwardRef<HTMLButtonElement, DialogTriggerProps>(
  ({ className, ...props }, ref) => (
    <ArkDialog.Trigger ref={ref} className={className} {...props} />
  )
);
DialogTrigger.displayName = "DialogTrigger";

const DialogBackdrop = React.forwardRef<HTMLDivElement, DialogBackdropProps>(
  ({ className, ...props }, ref) => (
    <ArkDialog.Backdrop
      ref={ref}
      className={cn(
        "fixed inset-0 z-50 bg-black/60 backdrop-blur-sm",
        "data-[state=open]:animate-in data-[state=open]:fade-in-0",
        "data-[state=closed]:animate-out data-[state=closed]:fade-out-0",
        className
      )}
      {...props}
    />
  )
);
DialogBackdrop.displayName = "DialogBackdrop";

const DialogPositioner = React.forwardRef<HTMLDivElement, DialogPositionerProps>(
  ({ className, ...props }, ref) => (
    <ArkDialog.Positioner
      ref={ref}
      className={cn(
        "fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto",
        className
      )}
      {...props}
    />
  )
);
DialogPositioner.displayName = "DialogPositioner";

const DialogContent = React.forwardRef<HTMLDivElement, DialogContentProps>(
  ({ className, children, ...props }, ref) => (
    <ArkDialog.Content
      ref={ref}
      className={cn(
        "relative z-50 w-full max-w-lg rounded-xl border border-border bg-card p-6 shadow-xl",
        "text-card-foreground",
        "data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
        "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
        "focus-visible:outline-none",
        className
      )}
      {...props}
    >
      {children}
    </ArkDialog.Content>
  )
);
DialogContent.displayName = "DialogContent";

const DialogTitle = React.forwardRef<HTMLHeadingElement, DialogTitleProps>(
  ({ className, ...props }, ref) => (
    <ArkDialog.Title
      ref={ref}
      className={cn("text-lg font-bold text-foreground leading-tight tracking-tight", className)}
      {...props}
    />
  )
);
DialogTitle.displayName = "DialogTitle";

const DialogDescription = React.forwardRef<HTMLParagraphElement, DialogDescriptionProps>(
  ({ className, ...props }, ref) => (
    <ArkDialog.Description
      ref={ref}
      className={cn("text-sm text-muted-foreground mt-1.5", className)}
      {...props}
    />
  )
);
DialogDescription.displayName = "DialogDescription";

const DialogCloseTrigger = React.forwardRef<HTMLButtonElement, DialogCloseTriggerProps>(
  ({ className, children, ...props }, ref) => (
    <ArkDialog.CloseTrigger
      ref={ref}
      className={cn(
        "absolute right-4 top-4 rounded-md p-1.5 text-muted-foreground hover:text-foreground",
        "hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        "disabled:pointer-events-none transition-colors",
        className
      )}
      {...props}
    >
      {children || <X className="h-4 w-4" />}
      <span className="sr-only">Close</span>
    </ArkDialog.CloseTrigger>
  )
);
DialogCloseTrigger.displayName = "DialogCloseTrigger";

const Dialog = Object.assign(DialogRoot, {
  Root: DialogRoot,
  Trigger: DialogTrigger,
  Backdrop: DialogBackdrop,
  Positioner: DialogPositioner,
  Content: DialogContent,
  Title: DialogTitle,
  Description: DialogDescription,
  CloseTrigger: DialogCloseTrigger,
  Context: ArkDialog.Context,
});

export {
  Dialog,
  DialogRoot,
  DialogTrigger,
  DialogBackdrop,
  DialogPositioner,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogCloseTrigger,
};
