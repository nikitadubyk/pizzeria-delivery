"use client";

import { Notifications, notifications } from "@mantine/notifications";
import { IconCheck, IconX } from "@tabler/icons-react";

export type AppNotificationInput = {
  title?: string;
  message: string;
};

const iconSize = 20;

const notificationClassNames = {
  root: "border-border bg-background",
  title: "text-h6 text-text",
  description: "text-body-sm text-muted",
};

const notificationStyles = {
  root: {
    paddingBlock: "var(--mantine-spacing-md)",
    paddingInline: "var(--mantine-spacing-lg)",
  },
  icon: {
    width: 36,
    height: 36,
    minWidth: 36,
  },
  title: {
    marginBottom: "var(--mantine-spacing-xs)",
  },
};

const closeButtonProps = { "aria-label": "Закрыть уведомление" };

export const NotificationProvider = () => (
  <Notifications
    autoClose={5000}
    containerWidth={460}
    position="top-right"
    zIndex={1100}
  />
);

export const showSuccessNotification = ({
  title = "Успешно",
  message,
}: AppNotificationInput) =>
  notifications.show({
    closeButtonProps,
    title,
    message,
    color: "success",
    icon: <IconCheck size={iconSize} />,
    classNames: notificationClassNames,
    styles: notificationStyles,
  });

export const showErrorNotification = ({
  title = "Ошибка",
  message,
}: AppNotificationInput) =>
  notifications.show({
    closeButtonProps,
    title,
    message,
    color: "failed",
    icon: <IconX size={iconSize} />,
    classNames: notificationClassNames,
    styles: notificationStyles,
  });
