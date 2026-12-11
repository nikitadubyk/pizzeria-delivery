import { MultiSelect, rem, Select, type ComboboxProps } from "@mantine/core";

import { cn, interactiveTransitionClassName } from "@/lib/class-names";

export const comboboxDefaults = {
  dropdownPadding: 4,
  offset: 6,
  radius: rem(12),
  width: "target",
} satisfies Partial<ComboboxProps>;

const fieldDefaults = {
  comboboxProps: comboboxDefaults,
  nothingFoundMessage: "Ничего не найдено",
  radius: comboboxDefaults.radius,
  size: "md",
} as const;

const sharedClassNames = {
  description: "text-sm leading-snug text-muted",
  dropdown:
    "overflow-hidden border-border bg-background shadow-[0_10px_24px] shadow-text/10 data-[composed]:pe-(--combobox-padding)",
  empty: "text-sm leading-snug text-muted",
  input: cn(
    "min-h-[max(2.75rem,var(--input-height))]",
    "[--input-bg:var(--app-color-background)] [--input-color:var(--app-color-text)] [--input-cursor:pointer]",
    "not-data-error:not-data-success:border-border",
    "hover:[--input-bg:var(--app-color-primary-soft)]",
    "hover:not-focus-within:not-disabled:not-data-disabled:not-has-[input:disabled]:not-data-error:not-data-success:border-primary-hover",
    "focus-within:not-data-error:not-data-success:border-primary-active",
    "focus-within:ring-2 focus-within:ring-primary-soft",
    interactiveTransitionClassName
  ),
  label:
    "leading-snug font-extrabold text-text group-hover/combobox:text-primary-active group-has-[input:disabled]/combobox:text-text",
  option: cn(
    "rounded-lg px-sm py-xs text-sm leading-snug text-text",
    "hover:not-data-[combobox-selected]:not-data-[combobox-disabled]:bg-primary-soft",
    "hover:not-data-[combobox-selected]:not-data-[combobox-disabled]:text-primary-active",
    "data-[combobox-selected]:bg-primary data-[combobox-selected]:text-primary-contrast",
    "data-[combobox-disabled]:opacity-50",
    interactiveTransitionClassName
  ),
  options: "grid gap-2xs",
  root: "group/combobox has-[input:disabled]:cursor-not-allowed",
  wrapper: "[--input-padding:var(--app-space-sm)]",
};

export const pizzeriaComboboxTheme = {
  Select: Select.extend({
    defaultProps: { ...fieldDefaults, pointer: true },
    classNames: (_theme, { unstyled }) =>
      unstyled
        ? {}
        : {
            ...sharedClassNames,
            section:
              "cursor-pointer text-muted group-has-[input:disabled]/combobox:cursor-not-allowed",
          },
  }),
  MultiSelect: MultiSelect.extend({
    defaultProps: fieldDefaults,
    classNames: (_theme, { unstyled }) =>
      unstyled
        ? {}
        : { ...sharedClassNames, pill: "bg-primary-soft text-primary-active" },
  }),
};
