"use client";

import Link from "next/link";

import { useStorefrontRouter } from "@/hooks/use-storefront-router";
import { cn } from "@/lib/class-names";

import { footerLinkClassName } from "./config";
import type { FooterLinksProps } from "./types";

export function FooterNavigation() {
  const router = useStorefrontRouter();
  return (
    <nav aria-label="Навигация в подвале">
      <h2 className="text-label mt-0 mb-2">Разделы</h2>
      <FooterLinks
        links={router.topLinks("footer")}
        className="text-body-sm grid gap-2"
      />
    </nav>
  );
}

export const FooterLinks = ({ links, className }: FooterLinksProps) => (
  <ul className={cn("m-0 list-none p-0", className)}>
    {links.map(({ href, label }) => (
      <li key={href}>
        <Link className={footerLinkClassName} href={href}>
          {label}
        </Link>
      </li>
    ))}
  </ul>
);
