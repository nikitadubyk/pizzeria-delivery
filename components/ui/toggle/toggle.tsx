"use client";

import { Switch as MantineSwitch, type SwitchProps } from "@mantine/core";

export type AppToggleProps = SwitchProps;

export function Toggle(props: AppToggleProps) {
  return <MantineSwitch {...props} />;
}
