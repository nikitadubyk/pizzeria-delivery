"use client";

import {
  Checkbox as MantineCheckbox,
  type CheckboxGroupProps as MantineCheckboxGroupProps,
  type CheckboxProps,
} from "@mantine/core";
import { choiceCardPaddingClassNames } from "@/components/theme-choice-controls";
import { cn, interactiveTransitionClassName } from "@/lib/class-names";
import type { ReactNode } from "react";

export type AppCheckboxProps = CheckboxProps;

export function Checkbox(props: AppCheckboxProps) {
  return <MantineCheckbox {...props} />;
}

export type CheckboxGroupOption = {
  value: string;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
};

export type CheckboxGroupCardPadding = keyof typeof choiceCardPaddingClassNames;

export type CheckboxGroupProps = Omit<MantineCheckboxGroupProps, "children"> & {
  cardPadding?: CheckboxGroupCardPadding;
  options: CheckboxGroupOption[];
};

export function CheckboxGroup({
  cardPadding = "compact",
  disabled,
  options,
  ...props
}: CheckboxGroupProps) {
  return (
    <MantineCheckbox.Group disabled={disabled} {...props}>
      <div className="grid w-full min-w-0 gap-3 md:grid-cols-3">
        {options.map((option) => {
          const isDisabled = disabled || option.disabled;

          return (
            <MantineCheckbox.Card
              key={option.value}
              value={option.value}
              disabled={isDisabled}
              className={choiceCardPaddingClassNames[cardPadding]}
            >
              <span className="gap-sm flex w-full min-w-0 items-center">
                <MantineCheckbox.Indicator disabled={isDisabled} />
                <span className="grid min-w-0 gap-0.5">
                  <span className="font-extrabold select-none">
                    {option.label}
                  </span>
                  {option.description ? (
                    <span
                      className={cn(
                        "text-muted group-hover/choice-card:group-enabled/choice-card:text-primary-active text-sm select-none",
                        interactiveTransitionClassName
                      )}
                    >
                      {option.description}
                    </span>
                  ) : null}
                </span>
              </span>
            </MantineCheckbox.Card>
          );
        })}
      </div>
    </MantineCheckbox.Group>
  );
}
