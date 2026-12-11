"use client";

import {
  Radio as MantineRadio,
  type RadioGroupProps as MantineRadioGroupProps,
  type RadioProps,
} from "@mantine/core";
import { choiceCardPaddingClassNames } from "@/components/theme-choice-controls";
import { cn, interactiveTransitionClassName } from "@/lib/class-names";
import type { ReactNode } from "react";

export function Radio(props: RadioProps) {
  return <MantineRadio {...props} />;
}

export type RadioGroupOption = {
  value: string;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
};

export type RadioGroupCardPadding = keyof typeof choiceCardPaddingClassNames;

export type RadioGroupProps = Omit<MantineRadioGroupProps, "children"> & {
  cardPadding?: RadioGroupCardPadding;
  options: RadioGroupOption[];
};

export function RadioGroup({
  cardPadding = "compact",
  disabled,
  options,
  ...props
}: RadioGroupProps) {
  return (
    <MantineRadio.Group disabled={disabled} {...props}>
      <div className="grid w-full min-w-0 gap-3 md:grid-cols-3">
        {options.map((option) => {
          const isDisabled = disabled || option.disabled;

          return (
            <MantineRadio.Card
              key={option.value}
              value={option.value}
              disabled={isDisabled}
              className={choiceCardPaddingClassNames[cardPadding]}
            >
              <span className="gap-sm flex w-full min-w-0 items-center">
                <MantineRadio.Indicator disabled={isDisabled} />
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
            </MantineRadio.Card>
          );
        })}
      </div>
    </MantineRadio.Group>
  );
}
