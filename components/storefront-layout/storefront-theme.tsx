"use client";

import { MantineProvider } from "@mantine/core";
import { useId, useMemo, useRef, type ReactNode } from "react";

import { createPizzeriaTheme } from "@/components/theme";

type StorefrontThemeProps = {
  children: ReactNode;
  className: string;
  primaryColor?: string | null;
};

export function StorefrontTheme({
  children,
  className,
  primaryColor,
}: StorefrontThemeProps) {
  const themeId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const theme = useMemo(
    () => (primaryColor ? createPizzeriaTheme(primaryColor) : null),
    [primaryColor]
  );

  const content = (
    <div
      className={className}
      data-storefront-theme={theme ? themeId : undefined}
      ref={rootRef}
    >
      {children}
    </div>
  );

  if (!theme) return content;

  return (
    <MantineProvider
      {...theme}
      cssVariablesSelector={`[data-storefront-theme="${themeId}"]`}
      getRootElement={() => rootRef.current ?? undefined}
      withGlobalClasses={false}
    >
      {content}
    </MantineProvider>
  );
}
