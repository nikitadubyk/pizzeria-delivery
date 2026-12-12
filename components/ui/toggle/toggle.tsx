"use client";

import { Switch as MantineSwitch, type SwitchProps } from "@mantine/core";

export type AppToggleProps = SwitchProps;

export const Toggle = (props: AppToggleProps) => <MantineSwitch {...props} />;
