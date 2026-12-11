import { Checkbox, Radio, rem, Switch } from "@mantine/core";

import {
  cn,
  interactiveMotionTransitionClassName,
  interactiveTransitionClassName,
} from "@/lib/class-names";

const labelCursor =
  "cursor-pointer group-has-[input:disabled]/choice:cursor-not-allowed";
const choiceControlCursor = "cursor-pointer disabled:cursor-not-allowed";

const choiceClassNames = {
  body: labelCursor,
  description: cn(
    "text-muted select-none group-hover/choice:group-has-[input:enabled]/choice:text-primary-active",
    labelCursor,
    interactiveTransitionClassName
  ),
  label: cn(
    "font-extrabold text-text select-none group-hover/choice:group-has-[input:enabled]/choice:text-primary-active",
    labelCursor,
    interactiveTransitionClassName
  ),
  labelWrapper: labelCursor,
  root: "group/choice cursor-pointer has-[input:disabled]:cursor-not-allowed",
};

const checkableClassName = cn(
  choiceControlCursor,
  "group-hover/choice:enabled:not-checked:not-data-indeterminate:border-primary-hover",
  "group-hover/choice:enabled:not-checked:not-data-indeterminate:bg-primary-soft",
  interactiveTransitionClassName
);

export const choiceCardPaddingClassNames = {
  compact: "min-h-11 px-4 py-2",
  comfortable: "min-h-16 px-5 py-4",
  dense: "min-h-10 p-2",
};

const choiceCardClassNames = {
  card: cn(
    "group/choice-card relative flex w-full items-center border-border bg-background text-left text-text",
    "shadow-[0_1px_3px] shadow-text/10 enabled:cursor-pointer disabled:cursor-not-allowed disabled:opacity-60",
    "enabled:hover:not-data-checked:border-primary-hover enabled:hover:not-data-checked:bg-primary-soft enabled:hover:text-primary-active",
    "enabled:data-checked:border-primary enabled:data-checked:bg-primary-soft enabled:data-checked:text-primary-active",
    "enabled:active:border-primary-active focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-active",
    interactiveTransitionClassName
  ),
};

const choiceIndicatorClassNames = {
  indicator: cn(
    "shrink-0",
    "group-hover/choice-card:group-enabled/choice-card:not-data-checked:border-primary-hover",
    "group-hover/choice-card:group-enabled/choice-card:not-data-checked:bg-primary-soft",
    interactiveTransitionClassName
  ),
};

const cardDefaults = { radius: rem(14) };

export const pizzeriaChoiceControlTheme = {
  Checkbox: Checkbox.extend({
    defaultProps: { radius: "sm", color: "brand" },
    classNames: (_theme, { unstyled }) =>
      unstyled ? {} : { ...choiceClassNames, input: checkableClassName },
  }),
  Radio: Radio.extend({
    defaultProps: { color: "brand" },
    classNames: (_theme, { unstyled }) =>
      unstyled ? {} : { ...choiceClassNames, radio: checkableClassName },
  }),
  Switch: Switch.extend({
    defaultProps: { color: "brand", size: "md" },
    classNames: (_theme, { unstyled }) =>
      unstyled
        ? {}
        : {
            ...choiceClassNames,
            input: choiceControlCursor,
            thumb: cn(
              "group-active/choice:group-has-[input:enabled]/choice:scale-95",
              interactiveMotionTransitionClassName
            ),
            track: cn(
              labelCursor,
              "group-hover/choice:group-has-[input:enabled:not(:checked)]/choice:bg-surface-muted",
              "group-hover/choice:group-has-[input:enabled:checked]/choice:bg-primary-hover",
              interactiveTransitionClassName
            ),
          },
  }),
  CheckboxCard: Checkbox.Card.extend({
    defaultProps: cardDefaults,
    classNames: (_theme, { unstyled }) =>
      unstyled ? {} : choiceCardClassNames,
  }),
  RadioCard: Radio.Card.extend({
    defaultProps: cardDefaults,
    classNames: (_theme, { unstyled }) =>
      unstyled ? {} : choiceCardClassNames,
  }),
  CheckboxIndicator: Checkbox.Indicator.extend({
    classNames: (_theme, { unstyled }) =>
      unstyled ? {} : choiceIndicatorClassNames,
  }),
  RadioIndicator: Radio.Indicator.extend({
    classNames: (_theme, { unstyled }) =>
      unstyled ? {} : choiceIndicatorClassNames,
  }),
};
