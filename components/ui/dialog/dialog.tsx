"use client";

import {
  FocusTrap,
  Modal as MantineModal,
  type ModalProps as MantineModalProps,
} from "@mantine/core";
import { dialogOverlayDefaults } from "@/components/theme/dialog";
import { cn } from "@/lib/class-names";
import type { FormHTMLAttributes, ReactNode } from "react";

export type AppDialogTone =
  "primary" | "success" | "info" | "warning" | "danger" | "failed" | "neutral";

export type AppDialogProps = Omit<
  MantineModalProps,
  "children" | "title" | "variant"
> & {
  actions?: ReactNode;
  children?: ReactNode;
  description?: ReactNode;
  formProps?: Omit<FormHTMLAttributes<HTMLFormElement>, "children">;
  icon?: ReactNode;
  title?: ReactNode;
  tone?: AppDialogTone;
  preventInitialFocus?: boolean;
  withAccent?: boolean;
  variant?: "default" | "plain";
};

const plainDialogProps = {
  size: "29rem",
  xOffset: "0.75rem",
  yOffset: "0.75rem",
  classNames: {
    inner: "inset-x-0",
    content: "max-h-[calc(100dvh-1.5rem)]! border-0! rounded-3xl!",
    header:
      "min-h-0! border-b-0! px-5! pt-5! pb-1! sm:px-7! sm:pt-7! landscape:max-lg:pt-3!",
    title: "text-h3!",
    close: "bg-text/5! text-text! hover:bg-text/10! size-8! shrink-0",
    body: "min-w-0 px-5! pb-5! sm:px-7! sm:pb-6! landscape:max-lg:pb-3!",
  },
} satisfies Partial<MantineModalProps>;

const toneClassNames: Record<
  AppDialogTone,
  {
    accent: string;
    icon: string;
  }
> = {
  danger: {
    accent: "bg-danger",
    icon: "border-danger-soft bg-danger-soft text-danger-active",
  },
  failed: {
    accent: "bg-failed",
    icon: "border-failed-soft bg-failed-soft text-failed-active",
  },
  info: {
    accent: "bg-info",
    icon: "border-info-soft bg-info-soft text-info-active",
  },
  neutral: {
    accent: "bg-secondary",
    icon: "border-secondary-soft bg-secondary-soft text-secondary-active",
  },
  primary: {
    accent: "bg-primary",
    icon: "border-primary-soft bg-primary-soft text-primary-ink",
  },
  success: {
    accent: "bg-success",
    icon: "border-success-soft bg-success-soft text-success-active",
  },
  warning: {
    accent: "bg-warning",
    icon: "border-warning-soft bg-warning-soft text-warning-active",
  },
};

export function Dialog({
  actions,
  children,
  closeButtonProps,
  description,
  formProps,
  icon,
  overlayProps,
  preventInitialFocus = false,
  title,
  tone = "primary",
  variant = "default",
  withAccent = variant === "default",
  ...props
}: AppDialogProps) {
  const plain = variant === "plain";
  const renderedTitle = title ? (
    <span className="gap-sm flex min-w-0 items-center">
      {icon ? (
        <span
          aria-hidden="true"
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-full border sm:size-10",
            toneClassNames[tone].icon
          )}
        >
          {icon}
        </span>
      ) : null}
      <span className="min-w-0 truncate">{title}</span>
    </span>
  ) : undefined;

  const content = (
    <DialogContent
      actions={actions}
      description={description}
      variant={variant}
    >
      {children}
    </DialogContent>
  );
  return (
    <MantineModal
      closeButtonProps={{
        "aria-label": "Закрыть диалог",
        ...closeButtonProps,
      }}
      overlayProps={
        overlayProps && { ...dialogOverlayDefaults, ...overlayProps }
      }
      {...(plain && plainDialogProps)}
      title={renderedTitle}
      {...props}
    >
      {preventInitialFocus ? <FocusTrap.InitialFocus /> : null}

      {withAccent ? (
        <div
          aria-hidden="true"
          className={cn(
            "-mx-4 mb-4 h-1 shrink-0 sm:-mx-6 sm:mb-5",
            toneClassNames[tone].accent
          )}
        />
      ) : null}

      {formProps ? (
        <form
          {...formProps}
          className={cn("flex min-h-0 flex-1 flex-col", formProps.className)}
        >
          {content}
        </form>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">{content}</div>
      )}
    </MantineModal>
  );
}

function DialogContent({
  actions,
  children,
  description,
  variant,
}: Pick<AppDialogProps, "actions" | "children" | "description" | "variant">) {
  const plain = variant === "plain";
  return (
    <>
      <div
        className={cn(
          "min-h-0 flex-1 overflow-y-auto overscroll-contain",
          !plain && "[scrollbar-gutter:stable]"
        )}
      >
        <div className={cn("gap-md grid min-w-0", !plain && "pr-1")}>
          {description ? (
            <p className="text-muted text-body-sm m-0">{description}</p>
          ) : null}

          {children ? (
            <div className="text-text min-w-0">{children}</div>
          ) : null}
        </div>
      </div>

      {actions ? (
        <div className="mt-md border-border pt-md flex shrink-0 flex-col-reverse gap-2 border-t md:flex-row md:flex-wrap md:justify-end [&>*]:w-full md:[&>*]:w-auto">
          {actions}
        </div>
      ) : null}
    </>
  );
}
