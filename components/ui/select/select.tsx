"use client";

import {
  Select as MantineSelect,
  type SelectProps as MantineSelectProps,
} from "@mantine/core";

import { comboboxDefaults } from "@/components/theme-combobox";

export type AppSelectProps = MantineSelectProps;

export const Select = ({ comboboxProps, ...props }: AppSelectProps) => (
  <MantineSelect
    {...props}
    comboboxProps={comboboxProps && { ...comboboxDefaults, ...comboboxProps }}
  />
);
