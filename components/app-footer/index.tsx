import { Image } from "@mantine/core";
import { IconPizza } from "@tabler/icons-react";
import Link from "next/link";

import { cn } from "@/lib/class-names";

import { PageContainer } from "../page-container";
import {
  defaultFooterLinks,
  defaultFooterSalesPoints,
  footerLinkClassName,
} from "./config";
import { FooterLinks } from "./footer-links";
import { FooterSocialLinks } from "./footer-social-links";
import type { AppFooterProps } from "./types";

export { defaultFooterLinks, defaultFooterSalesPoints } from "./config";
export type {
  AppFooterProps,
  FooterLink,
  FooterSalesPoint,
  FooterSocialNetwork,
} from "./types";

export const AppFooter = ({
  className,
  brandCaption = "Пиццерия и доставка",
  brandImageAlt,
  brandImageSrc,
  brandName = "Вкусно Дома",
  description = "Готовим пиццу после заказа и доставляем её горячей.",
  developerHref,
  developerName,
  homeHref = "/",
  legalLinks = [],
  links = defaultFooterLinks,
  salesPoints = defaultFooterSalesPoints,
  socialLinks,
  ...props
}: AppFooterProps) => (
  <footer
    className={cn(
      "border-border bg-surface-muted text-text border-t",
      className
    )}
    {...props}
  >
    <PageContainer className="py-8 sm:py-10">
      <div
        className={cn(
          "grid gap-x-8 gap-y-7 sm:grid-cols-2",
          salesPoints.length > 0 &&
            "lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.65fr)_minmax(0,1.6fr)]"
        )}
      >
        <div className="min-w-0">
          <Link
            aria-label={`${brandName} — на главную`}
            className={cn(
              footerLinkClassName,
              "inline-flex items-center gap-3 hover:no-underline"
            )}
            href={homeHref}
          >
            <span className="bg-primary text-primary-contrast flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl">
              {brandImageSrc ? (
                <Image
                  alt={brandImageAlt ?? ""}
                  className="bg-surface size-full"
                  fit="contain"
                  src={brandImageSrc}
                />
              ) : (
                <IconPizza aria-hidden="true" size={26} />
              )}
            </span>
            <span className="min-w-0">
              <span className="text-h4 block wrap-break-word">{brandName}</span>
              <span className="text-muted text-body-sm block">
                {brandCaption}
              </span>
            </span>
          </Link>
          {description && (
            <p className="text-muted text-body-sm mt-3 mb-0 max-w-64">
              {description}
            </p>
          )}
        </div>

        {links.length > 0 && (
          <nav aria-label="Навигация в подвале">
            <h2 className="text-label mt-0 mb-2">Разделы</h2>
            <FooterLinks links={links} className="text-body-sm grid gap-2" />
          </nav>
        )}

        {salesPoints.length > 0 && (
          <section
            aria-label="Адреса и часы работы"
            className="scroll-mt-(--storefront-scroll-offset) sm:col-span-2 lg:col-span-1"
            id="contacts"
          >
            <h2 className="text-label mt-0 mb-2">Адреса и часы работы</h2>
            <ul
              className={cn(
                "text-body-sm m-0 grid list-none gap-x-5 gap-y-4 p-0",
                salesPoints.length > 1 && "sm:grid-cols-2"
              )}
            >
              {salesPoints.map(({ address, hours, name, phone }) => (
                <li key={`${name}-${address}`} className="min-w-0">
                  <p className="text-label m-0">{name}</p>
                  <p className="text-muted m-0">{address}</p>
                  <p className="text-muted m-0">{hours}</p>
                  {phone && (
                    <a
                      className={cn(footerLinkClassName, "mt-1 inline-block")}
                      href={`tel:${phone.replace(/[^\d+]/g, "")}`}
                    >
                      {phone}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <div className="border-border mt-7 flex flex-col gap-4 border-t pt-5 sm:mt-8 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-body-sm grid gap-2">
          {legalLinks.length > 0 && (
            <nav aria-label="Документы">
              <FooterLinks
                links={legalLinks}
                className="flex flex-wrap gap-x-4 gap-y-2"
              />
            </nav>
          )}
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            <p className="text-muted m-0">
              © {new Date().getFullYear()} {brandName}
            </p>
            {developerHref && developerName && (
              <a className={footerLinkClassName} href={developerHref}>
                {developerName}
              </a>
            )}
          </div>
        </div>
        <FooterSocialLinks links={socialLinks} />
      </div>
    </PageContainer>
  </footer>
);
