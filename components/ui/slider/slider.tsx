"use client";

import { Drawer } from "@mantine/core";
import type { ReactNode } from "react";
import { dialogOverlayDefaults } from "@/components/theme/dialog";

export type SliderProps = {
  opened: boolean;
  returnFocus?: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  headerAction?: ReactNode;
  footer?: ReactNode;
  closeLabel?: string;
};

export const Slider = ({
  opened,
  returnFocus = true,
  onClose,
  title,
  children,
  headerAction,
  footer,
  closeLabel = "Закрыть панель",
}: SliderProps) => (
  <Drawer.Root
    classNames={{
      root: "sm:[--drawer-offset:1.25rem]",
      inner: "inset-x-0",
      content:
        "bg-background text-text flex flex-col overflow-hidden sm:rounded-3xl",
      header:
        "bg-background grid shrink-0 grid-cols-[2.25rem_1fr_2.25rem] items-center gap-2 px-4 py-4 sm:px-6 sm:py-5",
      title: "text-h5 text-text text-center wrap-anywhere",
      close:
        "bg-surface-muted text-text hover:bg-primary-soft hover:text-primary-ink focus-visible:outline-primary-active size-9 cursor-pointer rounded-full focus-visible:outline-2",
      body: "flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain p-0 [scrollbar-width:thin] [scrollbar-color:var(--app-color-border)_transparent]",
    }}
    opened={opened}
    returnFocus={returnFocus}
    onClose={onClose}
    position="right"
    size="min(100%, 27rem)"
    withinPortal={false}
  >
    <Drawer.Overlay {...dialogOverlayDefaults} />
    <Drawer.Content>
      <Drawer.Header>
        <div>{headerAction}</div>
        <Drawer.Title>{title}</Drawer.Title>
        <Drawer.CloseButton aria-label={closeLabel} data-autofocus />
      </Drawer.Header>
      <Drawer.Body>{children}</Drawer.Body>
      {footer && (
        <div className="border-border bg-background shrink-0 border-t px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6 sm:pb-6">
          {footer}
        </div>
      )}
    </Drawer.Content>
  </Drawer.Root>
);
