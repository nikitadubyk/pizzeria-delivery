import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";

import { RestaurantMenu } from "@/components/restaurant-menu";
import { StorefrontName } from "@/components/storefront-layout/storefront-context";
import { EmptyState } from "@/components/ui";
import { getStorefrontMenu, hasStorefrontProduct } from "@/lib/storefront-menu";
import { storefrontAccess } from "../storefront-access";

import type { RestaurantStorefrontProps } from "./types";

export const storefrontMetadata: Metadata = {
  title: "Меню ресторана",
  description: "Актуальное меню ресторана с ценами и доступностью блюд.",
  robots: { index: false },
};

export const loadMenu = cache(async (slug: string) => {
  const access = await storefrontAccess(slug);
  const categories = access.isActive
    ? getStorefrontMenu(access.restaurant.id)
    : Promise.resolve([]);
  return { ...access, categories };
});

export async function RestaurantStorefront({
  slug,
  productSlug,
}: RestaurantStorefrontProps) {
  const menu = await loadMenu(slug);
  const categories = await menu.categories;
  if (productSlug && !hasStorefrontProduct(categories, productSlug)) notFound();

  if (menu.isActive) return <RestaurantMenu categories={categories} />;
  return (
    <>
      <h1 className="sr-only">
        Меню <StorefrontName />
      </h1>
      <EmptyState title="Ресторан временно не принимает заказы" />
    </>
  );
}
