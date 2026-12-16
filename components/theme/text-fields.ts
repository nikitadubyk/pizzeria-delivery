import { ColorInput, PasswordInput, Textarea, TextInput } from "@mantine/core";
import { MonthPickerInput } from "@mantine/dates";

import { cn, interactiveMotionTransitionClassName } from "@/lib/class-names";

export const fieldColorClassName =
  "not-disabled:not-data-disabled:not-has-[input:disabled]:bg-background not-disabled:not-data-disabled:not-has-[input:disabled]:hover:bg-primary-soft";

const fieldClassNames = {
  description: "text-body-sm text-muted",
  error: "text-caption text-danger-active",
  input: cn(
    fieldColorClassName,
    "not-data-error:not-data-success:border-border data-error:border-danger",
    "hover:not-focus-within:not-disabled:not-data-disabled:not-has-[input:disabled]:not-data-error:not-data-success:border-primary-hover",
    "focus-within:not-data-error:not-data-success:border-primary-active",
    "focus-within:ring-2 focus-within:ring-primary-soft data-error:focus-within:ring-danger-soft",
    interactiveMotionTransitionClassName
  ),
  label: "text-label text-text",
};

const singleLineClassNames = {
  ...fieldClassNames,
  input: cn("min-h-11", fieldClassNames.input),
  root: "w-full min-w-0",
  section: "text-muted",
};

const textInputClassNames = {
  ...singleLineClassNames,
  wrapper: "w-full min-w-0",
};

const singleLineDefaults = { radius: "xl", size: "md" } as const;

const calendarControl = cn(
  "text-text focus-visible:outline-primary-active disabled:text-muted",
  "enabled:not-data-selected:hover:bg-primary-soft enabled:not-data-selected:hover:text-primary-ink",
  "data-selected:bg-primary data-selected:text-primary-contrast",
  interactiveMotionTransitionClassName
);
const pickerControl = cn(calendarControl, "text-body-sm");

export const pizzeriaTextFieldTheme = {
  MonthPickerInput: MonthPickerInput.extend({
    defaultProps: {
      ...singleLineDefaults,
      popoverProps: {
        withinPortal: false,
        classNames: { dropdown: "bg-background border-border shadow-text/10" },
      },
    },
    classNames: (_theme, { unstyled }) =>
      unstyled
        ? {}
        : {
            ...singleLineClassNames,
            input: cn(singleLineClassNames.input, "text-body text-text"),
            placeholder: "text-body text-muted",
            monthsListControl: pickerControl,
            yearsListControl: pickerControl,
            calendarHeaderControl: calendarControl,
            calendarHeaderLevel: cn(calendarControl, "text-label-lg"),
          },
  }),
  ColorInput: ColorInput.extend({
    defaultProps: singleLineDefaults,
    classNames: (_theme, { unstyled }) =>
      unstyled ? {} : singleLineClassNames,
  }),
  TextInput: TextInput.extend({
    defaultProps: singleLineDefaults,
    classNames: (_theme, { unstyled }) => (unstyled ? {} : textInputClassNames),
  }),
  PasswordInput: PasswordInput.extend({
    defaultProps: singleLineDefaults,
    classNames: (_theme, { unstyled }) =>
      unstyled
        ? {}
        : {
            ...textInputClassNames,
            visibilityToggle: cn(
              "enabled:cursor-pointer enabled:hover:bg-primary-soft enabled:active:scale-95 disabled:cursor-not-allowed",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-active",
              interactiveMotionTransitionClassName
            ),
          },
  }),
  Textarea: Textarea.extend({
    defaultProps: { minRows: 4, radius: "lg", size: "md" },
    classNames: (_theme, { unstyled }) => (unstyled ? {} : fieldClassNames),
  }),
};
