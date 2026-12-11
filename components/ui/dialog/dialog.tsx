"use client";

import {
  FocusTrap,
  Modal as MantineModal,
  type ModalProps as MantineModalProps,
} from "@mantine/core";
import { dialogOverlayDefaults } from "@/components/theme-dialog";
import { cn } from "@/lib/class-names";
import type { FormHTMLAttributes, ReactNode } from "react";

export type AppDialogTone =
  "primary" | "success" | "info" | "warning" | "danger" | "failed" | "neutral";

export type AppDialogProps = Omit<MantineModalProps, "children" | "title"> & {
  actions?: ReactNode;
  children?: ReactNode;
  description?: ReactNode;
  formProps?: Omit<FormHTMLAttributes<HTMLFormElement>, "children">;
  icon?: ReactNode;
  title?: ReactNode;
  tone?: AppDialogTone;
  preventInitialFocus?: boolean;
  withAccent?: boolean;
};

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
    icon: "border-primary-soft bg-primary-soft text-primary-active",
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
  withAccent = true,
  ...props
}: AppDialogProps) {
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

  return (
    <MantineModal
      closeButtonProps={{
        "aria-label": "Закрыть диалог",
        ...closeButtonProps,
      }}
      overlayProps={
        overlayProps && { ...dialogOverlayDefaults, ...overlayProps }
      }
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
          <DialogContent actions={actions} description={description}>
            {children}
          </DialogContent>
        </form>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">
          <DialogContent actions={actions} description={description}>
            {children}
          </DialogContent>
        </div>
      )}
    </MantineModal>
  );
}

function DialogContent({
  actions,
  children,
  description,
}: Pick<AppDialogProps, "actions" | "children" | "description">) {
  return (
    <>
      <div className="min-h-0 flex-1 [scrollbar-gutter:stable] overflow-y-auto overscroll-contain">
        <div className="gap-md grid min-w-0 pr-1">
          {description ? (
            <p className="text-muted m-0 text-sm leading-snug">{description}</p>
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
