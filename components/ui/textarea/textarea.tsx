"use client";

import { Textarea as MantineTextarea, type TextareaProps } from "@mantine/core";

export type AppTextareaProps = TextareaProps;

export function Textarea(props: AppTextareaProps) {
  return <MantineTextarea {...props} />;
}
