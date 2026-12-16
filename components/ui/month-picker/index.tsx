"use client";

import { MonthPickerInput } from "@mantine/dates";
import { IconCalendarMonth } from "@tabler/icons-react";
import "dayjs/locale/ru";

import type { AppMonthPickerProps } from "./types";
export type { AppMonthPickerProps } from "./types";

export const MonthPicker = ({
  value,
  onChange,
  ...props
}: AppMonthPickerProps) => (
  <MonthPickerInput
    locale="ru"
    placeholder="Выберите месяц"
    leftSection={<IconCalendarMonth size={18} aria-hidden />}
    clearable
    clearButtonProps={{ "aria-label": "Сбросить месяц" }}
    ariaLabels={{
      yearLevelControl: "Выбрать год",
      previousYear: "Предыдущий год",
      nextYear: "Следующий год",
      previousDecade: "Предыдущее десятилетие",
      nextDecade: "Следующее десятилетие",
    }}
    {...props}
    value={value ? `${value}-01` : null}
    onChange={(date) => onChange(date?.slice(0, 7) ?? null)}
  />
);
