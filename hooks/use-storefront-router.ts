"use client";

import { useParams, usePathname, useRouter } from "next/navigation";
import { useStorefront } from "@/components/storefront-layout/storefront-context";
import {
  customerPages,
  storefrontHref,
  storefrontRoot,
  type ProductDestination,
  type StorefrontDestination,
} from "@/config/routes";
import { closeDialogUrl, openDialogUrl } from "@/lib/dialog-url";

export function useStorefrontRouter() {
  const { slug, isActive } = useStorefront();
  const params = useParams<{ slug?: string }>();
  const pathname = usePathname();
  return createStorefrontRouter(
    { slug: slug ?? params.slug, pathname, isActive },
    useRouter()
  );
}

export function createStorefrontRouter(
  {
    slug,
    pathname,
    isActive = true,
  }: { slug?: string; pathname: string; isActive?: boolean },
  router: Pick<ReturnType<typeof useRouter>, "push" | "replace" | "back">
) {
  const prefix = storefrontRoot(slug ?? null);
  const root =
    pathname === prefix || pathname.startsWith(`${prefix}/`) ? prefix : "/";
  const href = (destination: StorefrontDestination) =>
    storefrontHref(root, destination);

  function topLinks(section: "header" | "footer") {
    const home = { href: root, label: "Главная" };
    if (!isActive) return [home];

    const menu = {
      href: slug && !isCustomerPage(root, pathname) ? "#menu" : `${root}#menu`,
      label: "Меню",
    };
    if (slug) return [home, menu];

    const links = [
      menu,
      { href: `${root}#promotions`, label: "Акции" },
      { href: `${root}#contacts`, label: "Контакты" },
    ];
    return section === "header" ? [home, ...links] : links;
  }

  function push(destination: StorefrontDestination) {
    if (typeof destination === "object") {
      openDialogUrl(href(destination), root);
    } else {
      router.push(href(destination));
    }
  }

  function back(dialog?: ProductDestination) {
    if (dialog) {
      closeDialogUrl(href(dialog), root);
    } else if (hasStorefrontHistory(root)) {
      router.back();
    } else {
      router.replace(root);
    }
  }

  return { pathname, href, topLinks, push, back };
}

function isCustomerPage(root: string, pathname: string): boolean {
  return customerPages.some((page) => pathname === storefrontHref(root, page));
}

function hasStorefrontHistory(root: string): boolean {
  const { navigation } = window as Window & {
    navigation?: {
      currentEntry: { index: number } | null;
      entries(): { url: string | null }[];
    };
  };
  if (!navigation?.currentEntry || navigation.currentEntry.index < 1)
    return false;
  const previous = navigation.entries()[navigation.currentEntry.index - 1]?.url;
  if (!previous) return false;
  const url = new URL(previous);
  return (
    url.origin === window.location.origin &&
    (url.pathname === root || isCustomerPage(root, url.pathname))
  );
}
