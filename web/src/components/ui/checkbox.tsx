"use client";

import * as React from "react";
import { Checkbox as ArkCheckbox } from "@ark-ui/react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export type CheckboxRootProps = ArkCheckbox.RootProps;
export type CheckboxControlProps = ArkCheckbox.ControlProps;
export type CheckboxIndicatorProps = ArkCheckbox.IndicatorProps;
export type CheckboxLabelProps = ArkCheckbox.LabelProps;

const CheckboxRoot = React.forwardRef<HTMLLabelElement, CheckboxRootProps>(
  ({ className, ...props }, ref) => (
    <ArkCheckbox.Root
      ref={ref}
      className={cn(
        "group inline-flex items-center gap-2.5 cursor-pointer select-none text-sm font-medium",
        "data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
        className
      )}
      {...props}
    />
  )
);
CheckboxRoot.displayName = "CheckboxRoot";

const CheckboxControl = React.forwardRef<HTMLDivElement, CheckboxControlProps>(
  ({ className, children, ...props }, ref) => (
    <ArkCheckbox.Control
      ref={ref}
      className={cn(
        "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-border bg-background transition-all",
        "group-hover:border-primary",
        "data-[state=checked]:bg-primary data-[state=checked]:border-primary data-[state=checked]:text-primary-foreground",
        "group-focus-visible:ring-2 group-focus-visible:ring-ring group-focus-visible:ring-offset-2",
        className
      )}
      {...props}
    >
      {children || (
        <ArkCheckbox.Indicator>
          <Check className="h-3.5 w-3.5 text-white stroke-[3]" />
        </ArkCheckbox.Indicator>
      )}
    </ArkCheckbox.Control>
  )
);
CheckboxControl.displayName = "CheckboxControl";

const CheckboxLabel = React.forwardRef<HTMLSpanElement, CheckboxLabelProps>(
  ({ className, ...props }, ref) => (
    <ArkCheckbox.Label
      ref={ref}
      className={cn(
        "text-sm text-foreground transition-all",
        "group-data-[state=checked]:text-muted-foreground group-data-[state=checked]:line-through",
        className
      )}
      {...props}
    />
  )
);
CheckboxLabel.displayName = "CheckboxLabel";

export interface CheckboxProps extends Omit<ArkCheckbox.RootProps, "children"> {
  label?: React.ReactNode;
  children?: React.ReactNode;
}

const CheckboxBase = React.forwardRef<HTMLLabelElement, CheckboxProps>(
  ({ label, children, className, ...props }, ref) => {
    return (
      <CheckboxRoot ref={ref} className={className} {...props}>
        <CheckboxControl />
        <ArkCheckbox.HiddenInput />
        {(label || children) && (
          <CheckboxLabel>{label || children}</CheckboxLabel>
        )}
      </CheckboxRoot>
    );
  }
);
CheckboxBase.displayName = "Checkbox";

const Checkbox = Object.assign(CheckboxBase, {
  Root: CheckboxRoot,
  Control: CheckboxControl,
  Indicator: ArkCheckbox.Indicator,
  Label: CheckboxLabel,
  HiddenInput: ArkCheckbox.HiddenInput,
  Context: ArkCheckbox.Context,
});

export {
  Checkbox,
  CheckboxRoot,
  CheckboxControl,
  CheckboxLabel,
};
