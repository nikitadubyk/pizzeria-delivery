"use client";

import {
  Radio as MantineRadio,
  type RadioGroupProps as MantineRadioGroupProps,
  type RadioProps,
} from "@mantine/core";
import { choiceCardPaddingClassNames } from "@/components/theme-choice-controls";
import { cn, interactiveTransitionClassName } from "@/lib/class-names";
import type { ReactNode } from "react";

export const Radio = (props: RadioProps) => <MantineRadio {...props} />;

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

export const RadioGroup = ({
  cardPadding = "compact",
  disabled,
  options,
  ...props
}: RadioGroupProps) => (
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
                <span className="text-label-lg select-none">
                  {option.label}
                </span>
                {option.description ? (
                  <span
                    className={cn(
                      "text-muted group-hover/choice-card:group-enabled/choice-card:text-primary-ink text-body-sm select-none",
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
