import type { ComponentPropsWithoutRef } from "react";

export type FooterLink = {
  href: string;
  label: string;
};

export type FooterLinksProps = {
  links: FooterLink[];
  className?: string;
};

export type FooterSalesPoint = {
  address: string;
  hours: string;
  name: string;
  phone?: string;
};

export type FooterSocialNetwork = "vk" | "telegram" | "instagram" | "tiktok";

export type AppFooterProps = ComponentPropsWithoutRef<"footer"> & {
  brandCaption?: string;
  brandImageAlt?: string;
  brandImageSrc?: string;
  brandName?: string;
  description?: string | null;
  developerHref?: string;
  developerName?: string;
  homeHref?: string;
  legalLinks?: FooterLink[];
  links?: FooterLink[];
  salesPoints?: FooterSalesPoint[];
  socialLinks?: Partial<Record<FooterSocialNetwork, string>>;
};

export type FooterSocialLinksProps = {
  links: AppFooterProps["socialLinks"];
};
