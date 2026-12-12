"use client";

import { cn } from "@/lib/class-names";
import type { HTMLAttributes, ReactNode } from "react";

export const typographyVariants = {
  display: { element: "h1", className: "text-h1" },
  h1: { element: "h1", className: "text-h1" },
  h2: { element: "h2", className: "text-h2" },
  h3: { element: "h3", className: "text-h3" },
  h4: { element: "h4", className: "text-h4" },
  h5: { element: "h5", className: "text-h5" },
  h6: { element: "h6", className: "text-h6" },
  lead: { element: "p", className: "text-lead" },
  body: { element: "p", className: "text-body" },
  bodySm: { element: "p", className: "text-body-sm" },
  labelLg: { element: "span", className: "text-label-lg" },
  label: { element: "span", className: "text-label" },
  caption: { element: "span", className: "text-caption" },
  captionStrong: { element: "span", className: "text-caption-strong" },
  eyebrow: {
    element: "span",
    className: "text-caption-strong text-muted uppercase",
  },
} as const;

export type TypographyVariant = keyof typeof typographyVariants;
type TypographyElement =
  (typeof typographyVariants)[TypographyVariant]["element"];

export type TypographyProps = HTMLAttributes<HTMLElement> & {
  as?: TypographyElement;
  children: ReactNode;
  muted?: boolean;
  variant?: TypographyVariant;
};

export const Typography = ({
  children,
  className,
  muted,
  variant = "body",
  as: Component = typographyVariants[variant].element,
  ...props
}: TypographyProps) => (
  <Component
    className={cn(
      "text-text m-0",
      typographyVariants[variant].className,
      muted && "text-muted",
      className
    )}
    {...props}
  >
    {children}
  </Component>
);
