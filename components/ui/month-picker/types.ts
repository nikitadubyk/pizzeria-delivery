import type { MonthPickerInputProps } from "@mantine/dates";

export type AppMonthPickerProps = Omit<
  MonthPickerInputProps,
  "type" | "value" | "defaultValue" | "onChange"
> & {
  value: string | null;
  onChange: (month: string | null) => void;
};
