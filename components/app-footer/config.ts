import type { ActionIconProps } from "@mantine/core";
import {
  IconBrandInstagram,
  IconBrandTelegram,
  IconBrandTiktok,
  IconBrandVk,
} from "@tabler/icons-react";

import { cn, interactiveTransitionClassName } from "@/lib/class-names";

import type {
  FooterLink,
  FooterSalesPoint,
  FooterSocialNetwork,
} from "./types";

export const socialNetworks = {
  vk: { label: "ВКонтакте", Icon: IconBrandVk },
  telegram: { label: "Telegram", Icon: IconBrandTelegram },
  instagram: { label: "Instagram", Icon: IconBrandInstagram },
  tiktok: { label: "TikTok", Icon: IconBrandTiktok },
} satisfies Record<
  FooterSocialNetwork,
  { label: string; Icon: typeof IconBrandVk }
>;

const focusClassName =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-text";

export const footerLinkClassName = cn(
  "rounded-sm hover:underline",
  focusClassName
);

export const socialIconProps = {
  className: cn(
    "border-border bg-background text-text hover:bg-surface-muted disabled:border-border disabled:bg-surface disabled:text-muted disabled:opacity-100",
    focusClassName,
    interactiveTransitionClassName
  ),
  radius: "xl",
  size: 44,
  variant: "default",
} satisfies ActionIconProps;

export const defaultFooterLinks: FooterLink[] = [
  { href: "/#menu", label: "Меню" },
  { href: "/#promotions", label: "Акции" },
  { href: "/#contacts", label: "Контакты" },
];

export const defaultFooterSalesPoints: FooterSalesPoint[] = [
  {
    address: "ул. Комсомольская, 13",
    hours: "Ежедневно с 10:00 до 21:00",
    name: "Горловка",
    phone: "+7 (949) 000-56-56",
  },
  {
    address: "ул. Калинина, 1",
    hours: "Ежедневно с 10:00 до 20:00",
    name: "Енакиево",
    phone: "+7 (949) 501-11-00",
  },
];
