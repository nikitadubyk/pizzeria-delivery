import { ColorInput, PasswordInput, Textarea, TextInput } from "@mantine/core";

import { cn, interactiveMotionTransitionClassName } from "@/lib/class-names";

const fieldClassNames = {
  error: "text-danger",
  input: cn(
    "[--input-bg:var(--app-color-background)] not-data-error:[--input-color:var(--app-color-text)]",
    "hover:[--input-bg:var(--app-color-primary-soft)]",
    "not-data-error:not-data-success:border-border data-error:border-danger",
    "hover:not-focus-within:not-disabled:not-data-disabled:not-has-[input:disabled]:not-data-error:not-data-success:border-primary-hover",
    "focus-within:not-data-error:not-data-success:border-primary-active",
    "focus-within:ring-2 focus-within:ring-primary-soft data-error:focus-within:ring-danger-soft",
    interactiveMotionTransitionClassName
  ),
  label: "leading-snug font-extrabold text-text",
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

export const pizzeriaTextFieldTheme = {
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
