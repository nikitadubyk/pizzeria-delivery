"use client";

import { Textarea as MantineTextarea, type TextareaProps } from "@mantine/core";

export type AppTextareaProps = TextareaProps;

export const Textarea = (props: AppTextareaProps) => (
  <MantineTextarea {...props} />
);
