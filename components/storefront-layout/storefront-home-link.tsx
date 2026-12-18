"use client";

import Link from "next/link";
import { useStorefrontRouter } from "@/hooks/use-storefront-router";
import { useStorefront } from "./storefront-context";
import type { StorefrontHomeLinkProps } from "./types";

export function StorefrontHomeLink(props: StorefrontHomeLinkProps) {
  const router = useStorefrontRouter();
  const { name } = useStorefront();
  return (
    <Link
      {...props}
      aria-label={`На главную — ${name}`}
      href={router.href("home")}
    />
  );
}
