"use client";

import {
  Select as MantineSelect,
  type SelectProps as MantineSelectProps,
} from "@mantine/core";

import { comboboxDefaults } from "@/components/theme/combobox";

export type SelectValue = string | number;

export type AppSelectProps<Value extends SelectValue = string> =
  MantineSelectProps<Value>;

export const Select = <Value extends SelectValue = string>({
  comboboxProps,
  ...props
}: AppSelectProps<Value>) => (
  <MantineSelect<Value>
    {...props}
    comboboxProps={comboboxProps && { ...comboboxDefaults, ...comboboxProps }}
  />
);
