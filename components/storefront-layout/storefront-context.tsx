"use client";

import { createContext, useContext } from "react";
import type { Storefront, StorefrontProviderProps } from "./types";

const storefrontValue = (storefront?: Storefront) => ({
  name: storefront?.name ?? "Вкусно Дома",
  slug: storefront?.slug,
  isActive: storefront?.isActive ?? true,
  primaryColor: storefront?.primaryColor,
  phoneLabel: storefront ? null : "+7 800 333-00-60",
  customerAuth:
    storefront?.session === undefined
      ? undefined
      : { slug: storefront.slug, session: storefront.session },
});

const StorefrontContext = createContext(storefrontValue());

export const StorefrontProvider = ({
  value,
  children,
}: StorefrontProviderProps) => (
  <StorefrontContext value={storefrontValue(value)}>
    {children}
  </StorefrontContext>
);

export const useStorefront = () => useContext(StorefrontContext);

export const StorefrontName = () => useStorefront().name;
