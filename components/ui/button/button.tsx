"use client";

import {
  Button as MantineButton,
  createPolymorphicComponent,
  type ButtonProps,
} from "@mantine/core";
import { cn, interactiveMotionTransitionClassName } from "@/lib/class-names";
import { forwardRef, type ReactNode } from "react";

export type AppButtonVariant =
  "primary" | "secondary" | "ghost" | "dark" | "danger" | "muted";

export type AppButtonProps = Omit<ButtonProps, "color" | "variant"> & {
  variant?: AppButtonVariant;
  children: ReactNode;
};

const variants = {
  muted: {
    variant: "filled",
    className:
      "bg-surface-muted text-text enabled:hover:bg-primary-soft enabled:hover:text-primary-ink enabled:active:bg-primary enabled:active:text-primary-contrast",
  },
  primary: {
    variant: "filled",
    className:
      "bg-primary text-primary-contrast not-disabled:not-data-disabled:hover:bg-primary-hover",
  },
  secondary: {
    variant: "outline",
    className:
      "border-secondary bg-transparent text-secondary not-disabled:not-data-disabled:hover:bg-secondary-soft",
  },
  ghost: {
    variant: "subtle",
    className:
      "bg-transparent text-secondary not-disabled:not-data-disabled:hover:bg-secondary-soft",
  },
  dark: {
    variant: "filled",
    className:
      "bg-secondary text-secondary-contrast not-disabled:not-data-disabled:hover:bg-secondary-hover",
  },
  danger: {
    variant: "filled",
    className:
      "bg-danger-hover text-inverse-contrast not-disabled:not-data-disabled:hover:bg-danger-active",
  },
} satisfies Record<
  AppButtonVariant,
  { variant: ButtonProps["variant"]; className: string }
>;

const ButtonBase = forwardRef<HTMLButtonElement, AppButtonProps>(
  function Button(
    {
      variant = "primary",
      size = "md",
      children,
      className,
      loaderProps,
      ...props
    },
    ref
  ) {
    return (
      <MantineButton
        className={cn(
          variants[variant].className,
          "disabled:not-data-loading:bg-surface-muted disabled:not-data-loading:text-muted disabled:not-data-loading:border-transparent",
          "data-disabled:not-data-loading:bg-surface-muted data-disabled:not-data-loading:text-muted data-disabled:not-data-loading:border-transparent",
          size === "sm" && "text-label",
          size === "md" && "text-label-lg",
          "shadow-inverse/10 cursor-pointer shadow-sm disabled:cursor-not-allowed data-disabled:cursor-not-allowed",
          "not-disabled:not-data-disabled:not-data-loading:hover:shadow-md not-disabled:not-data-disabled:not-data-loading:active:shadow-sm",
          "focus-visible:outline-primary-active focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2",
          interactiveMotionTransitionClassName,
          className
        )}
        ref={ref}
        size={size}
        variant={variants[variant].variant}
        loaderProps={{ color: "currentColor", ...loaderProps }}
        {...props}
      >
        {children}
      </MantineButton>
    );
  }
);

export const Button = createPolymorphicComponent<"button", AppButtonProps>(
  ButtonBase
);
