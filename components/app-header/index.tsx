"use client";

import { Burger, Drawer, Image } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import {
  IconLogin2,
  IconPhone,
  IconPizza,
  IconShoppingCart,
  IconUser,
} from "@tabler/icons-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { CustomerLogoutButton } from "@/components/customer-auth/logout-button";
import type { CustomerAuthProps } from "@/components/customer-auth/types";
import { useCustomerSession } from "@/components/customer-auth/use-customer-session";

import { PageContainer } from "@/components/page-container";
import { formatKopecks } from "@/lib/money";
import { cn, interactiveMotionTransitionClassName } from "@/lib/class-names";

export type HeaderTopLink = {
  href: string;
  label: string;
};

export type AppHeaderProps = {
  cartHref?: string | null;
  cartItemsCount?: number;
  cartTotal?: number;
  onCartClick?: () => void;
  children?: ReactNode;
  homeHref?: string;
  logoImageAlt?: string;
  logoImageSrc?: string;
  phoneLabel?: string | null;
  pizzeriaName?: string;
  profileHref?: string | null;
  customerAuth?: CustomerAuthProps;
  topLinks?: HeaderTopLink[];
};

const CustomerAuthDialog = dynamic(() =>
  import("@/components/customer-auth").then(
    (module) => module.CustomerAuthDialog
  )
);

const iconSize = 18;

export const defaultHeaderTopLinks: HeaderTopLink[] = [
  { href: "/careers", label: "Работа у нас" },
  { href: "/about", label: "О нас" },
  { href: "/contacts", label: "Контакты" },
];

function AppLogo({
  href,
  imageAlt,
  imageSrc,
  name,
}: {
  href: string;
  imageAlt: string;
  imageSrc?: string;
  name: string;
}) {
  return (
    <Link
      aria-label={`На главную — ${name}`}
      className={cn(
        "focus-visible:outline-primary-active flex min-w-0 items-center gap-2.5 rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 sm:gap-3.5",
        interactiveMotionTransitionClassName
      )}
      href={href}
    >
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl lg:size-13 lg:rounded-2xl",
          !imageSrc && "bg-primary text-primary-contrast"
        )}
      >
        {imageSrc ? (
          <Image
            alt={imageAlt}
            className="h-full w-full object-contain"
            fit="contain"
            src={imageSrc}
          />
        ) : (
          <IconPizza aria-hidden="true" size={26} stroke={2.2} />
        )}
      </span>
      <span className="text-text text-h5 sm:text-h4 lg:text-h2 truncate">
        {name}
      </span>
    </Link>
  );
}

function HeaderControl({
  active,
  ariaLabel,
  children,
  className,
  href,
  onClick,
}: {
  active?: boolean;
  ariaLabel?: string;
  children: ReactNode;
  className?: string;
  href?: string | null;
  onClick?: () => void;
}) {
  const controlClassName = cn(
    "text-text/75 focus-visible:outline-primary-active rounded-xl text-label focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 disabled:cursor-not-allowed",
    href && "hover:text-primary-ink",
    active && "text-primary-ink",
    interactiveMotionTransitionClassName,
    className
  );

  if (!href) {
    return (
      <button
        aria-label={ariaLabel}
        className={controlClassName}
        disabled={!onClick}
        onClick={onClick}
        type="button"
      >
        {children}
      </button>
    );
  }

  return (
    <Link
      aria-current={active ? "page" : undefined}
      aria-label={ariaLabel}
      className={controlClassName}
      href={href}
      onClick={onClick}
    >
      {children}
    </Link>
  );
}

export function AppHeader({
  logoImageAlt,
  logoImageSrc,
  cartItemsCount = 0,
  cartTotal,
  cartHref = null,
  onCartClick,
  children,
  homeHref = "/",
  profileHref = null,
  customerAuth,
  phoneLabel = "+7 800 333-00-60",
  pizzeriaName = "Pizza Delivery",
  topLinks = defaultHeaderTopLinks,
}: AppHeaderProps) {
  const pathname = usePathname() ?? "/";
  const [menuOpened, menuHandlers] = useDisclosure(false);
  // Keep the active attempt when the customer temporarily hides the dialog.
  const [dialog, setDialog] = useState<"idle" | "open" | "closed">("idle");
  const signedIn = customerAuth?.signedIn ?? false;
  const sessionChanged = useCustomerSession(customerAuth);
  const profileLink =
    signedIn && customerAuth ? `/r/${customerAuth.slug}/profile` : profileHref;
  const onProfile = signedIn && pathname === profileLink;
  const openAuth =
    customerAuth && !signedIn && !profileLink
      ? () => {
          menuHandlers.close();
          setDialog("open");
        }
      : undefined;

  const getIsActive = (href: string | null) =>
    href !== null && (pathname === href || pathname.startsWith(`${href}/`));

  const cartPrice =
    cartItemsCount > 0 && cartTotal != null ? formatKopecks(cartTotal) : null;
  const phoneHref = phoneLabel && `tel:${phoneLabel.replace(/[^\d+]/g, "")}`;
  const resolvedLogoImageAlt = logoImageAlt ?? `Логотип ${pizzeriaName}`;

  return (
    <>
      {customerAuth && !signedIn && dialog !== "idle" && (
        <CustomerAuthDialog
          slug={customerAuth.slug}
          opened={dialog === "open"}
          onClose={() => setDialog("closed")}
          onSuccess={sessionChanged}
        />
      )}
      <Drawer
        classNames={{
          body: "flex flex-col",
          close:
            "text-muted hover:bg-primary-soft hover:text-primary-ink focus-visible:outline-primary-active",
          content: "bg-background text-text",
          header: "shrink-0 border-b border-border bg-background px-5 py-4",
          title: "text-h5 text-text",
        }}
        onClose={menuHandlers.close}
        opened={menuOpened}
        position="left"
        size="min(88vw, 360px)"
        styles={{
          body: {
            flex: "1 1 0",
            minHeight: 0,
            padding: "20px 20px 24px",
          },
          content: {
            display: "flex",
            flexDirection: "column",
            height: "100%",
          },
        }}
        title="Меню"
        withinPortal={false}
      >
        <div className="bg-primary-soft rounded-2xl p-4">
          <AppLogo
            href={homeHref}
            imageAlt={resolvedLogoImageAlt}
            imageSrc={logoImageSrc}
            name={pizzeriaName}
          />
        </div>

        <nav aria-label="Разделы сайта" className="mt-5 grid gap-2">
          {topLinks.map((item) => (
            <HeaderControl
              active={getIsActive(item.href)}
              className="border-border bg-background hover:border-primary/30 hover:bg-primary-soft text-label-lg shadow-inverse/10 flex min-h-12 items-center rounded-2xl border px-4 shadow-sm"
              href={item.href}
              key={item.href}
              onClick={menuHandlers.close}
            >
              {item.label}
            </HeaderControl>
          ))}
        </nav>

        <div className="border-border mt-auto grid gap-2 border-t pt-5">
          {!onProfile && (
            <HeaderControl
              active={getIsActive(profileLink)}
              className="bg-surface-muted text-text disabled:text-muted text-label-lg flex min-h-12 items-center gap-2 rounded-2xl px-4"
              href={profileLink}
              onClick={profileLink ? menuHandlers.close : openAuth}
            >
              {signedIn ? (
                <IconUser aria-hidden="true" size={iconSize} />
              ) : (
                <IconLogin2 aria-hidden="true" size={iconSize} />
              )}
              {signedIn ? "Мой профиль" : "Войти"}
            </HeaderControl>
          )}
          {phoneHref && (
            <a
              aria-label={`Позвонить в пиццерию: ${phoneLabel}`}
              className={cn(
                "border-border text-text hover:border-primary/30 hover:text-primary-ink focus-visible:outline-primary-active text-label-lg flex min-h-12 items-center gap-2 rounded-2xl border px-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4",
                interactiveMotionTransitionClassName
              )}
              href={phoneHref}
            >
              <IconPhone aria-hidden="true" size={iconSize} />
              {phoneLabel}
            </a>
          )}
        </div>
      </Drawer>

      <div className="bg-background from-primary-soft to-primary-soft border-border hidden h-10 border-b bg-linear-to-b lg:block">
        <PageContainer className="flex h-full items-center">
          <nav
            aria-label="Разделы сайта"
            className="flex min-w-0 items-center gap-6"
          >
            {topLinks.map((item) => (
              <HeaderControl
                key={item.href}
                href={item.href}
                active={getIsActive(item.href)}
                className="inline-flex items-center py-1"
              >
                {item.label}
              </HeaderControl>
            ))}
          </nav>
        </PageContainer>
      </div>

      <header
        aria-label="Основная навигация пиццерии"
        className="bg-background from-primary-soft to-primary-soft text-text sticky top-0 z-30 bg-linear-to-b"
      >
        <PageContainer className="h-storefront-brand lg:h-storefront-brand-lg flex items-center gap-2 sm:gap-3">
          <Burger
            aria-label={menuOpened ? "Закрыть меню" : "Открыть меню"}
            className="text-text focus-visible:outline-primary-active shrink-0 rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 lg:hidden"
            color="currentColor"
            onClick={menuHandlers.toggle}
            opened={menuOpened}
            size="sm"
          />

          <AppLogo
            href={homeHref}
            imageAlt={resolvedLogoImageAlt}
            imageSrc={logoImageSrc}
            name={pizzeriaName}
          />

          <div className="ml-auto flex shrink-0 items-center gap-3">
            {(cartHref || onCartClick || cartItemsCount > 0) && (
              <HeaderControl
                active={getIsActive(cartHref)}
                ariaLabel={cartPrice ? `Корзина, ${cartPrice}` : "Корзина"}
                className={cn(
                  "bg-primary text-primary-contrast relative inline-flex size-10 items-center justify-center gap-2 rounded-full disabled:opacity-80 lg:h-12 lg:w-auto lg:px-5",
                  (cartHref || onCartClick) &&
                    "hover:bg-primary-hover hover:text-primary-contrast cursor-pointer"
                )}
                href={cartHref}
                onClick={onCartClick}
              >
                <IconShoppingCart aria-hidden="true" size={20} />
                <span className="hidden tabular-nums lg:inline">
                  {cartPrice ?? "Корзина"}
                </span>
                {cartItemsCount > 0 && (
                  <span
                    aria-hidden="true"
                    className="bg-secondary-active text-secondary-contrast ring-primary-soft text-caption-strong absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full px-1 ring-2 lg:hidden"
                  >
                    {cartItemsCount}
                  </span>
                )}
              </HeaderControl>
            )}
            {onProfile && customerAuth ? (
              <CustomerLogoutButton
                slug={customerAuth.slug}
                onSuccess={sessionChanged}
              />
            ) : (
              <HeaderControl
                ariaLabel={signedIn ? "Мой профиль" : "Войти"}
                active={getIsActive(profileLink)}
                className={cn(
                  "bg-background text-text disabled:text-muted items-center justify-center rounded-full",
                  signedIn
                    ? "inline-flex size-10 lg:size-12"
                    : "hidden h-12 px-6 lg:inline-flex",
                  (profileLink || openAuth) &&
                    "hover:text-primary-ink cursor-pointer hover:shadow-sm"
                )}
                href={profileLink}
                onClick={openAuth}
              >
                {signedIn ? (
                  <IconUser size={23} stroke={2} aria-hidden="true" />
                ) : (
                  "Войти"
                )}
              </HeaderControl>
            )}
          </div>
        </PageContainer>
        {children}
      </header>
    </>
  );
}
