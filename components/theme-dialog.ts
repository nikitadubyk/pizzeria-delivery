import { Modal } from "@mantine/core";

import { cn, interactiveMotionTransitionClassName } from "@/lib/class-names";

export const dialogOverlayDefaults = { backgroundOpacity: 0.42, blur: 4 };

const dialogClassNames = {
  body: "flex min-h-0 flex-1 flex-col overflow-hidden px-4 pt-0 pb-4 text-text sm:px-6 sm:pb-6",
  close: cn(
    "cursor-pointer rounded-full text-muted hover:bg-primary-soft hover:text-primary-active active:scale-95",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-active",
    interactiveMotionTransitionClassName
  ),
  content:
    "flex max-h-[calc(100dvh-2rem)] flex-col overflow-hidden border border-border bg-background text-text shadow-[0_24px_60px] shadow-text/18 sm:max-h-[calc(100dvh-4rem)]",
  header:
    "shrink-0 items-start gap-sm border-b border-border bg-background px-4 py-3 text-text sm:px-6 sm:py-4",
  title: "min-w-0 text-lg leading-snug font-extrabold text-text",
};

export const pizzeriaDialogTheme = {
  Modal: Modal.extend({
    defaultProps: {
      centered: true,
      overlayProps: dialogOverlayDefaults,
      radius: "xl",
      size: "md",
    },
    classNames: (_theme, { unstyled }) => (unstyled ? {} : dialogClassNames),
  }),
};
