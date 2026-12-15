import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AppFooter } from "@/components/app-footer";
import { RestaurantMenu } from "@/components/restaurant-menu";
import { StorefrontLayout } from "@/components/storefront-layout";
import { EmptyState } from "@/components/ui";
import { findPublicRestaurantBySlug } from "@/lib/prisma";
import { getStorefrontMenu, hasStorefrontProduct } from "@/lib/storefront-menu";
import { isRestaurantSlug } from "@/lib/validation/restaurant-slug";

import type { RestaurantStorefrontProps } from "./types";

export const storefrontMetadata: Metadata = {
  title: "Меню ресторана",
  description: "Актуальное меню ресторана с ценами и доступностью блюд.",
  robots: { index: false },
};

export async function RestaurantStorefront({
  slug,
  productSlug,
}: RestaurantStorefrontProps) {
  if (!isRestaurantSlug(slug)) notFound();

  const restaurant = await findPublicRestaurantBySlug(slug);
  if (!restaurant) notFound();

  const isActive = restaurant.status === "ACTIVE";
  const categories = isActive ? await getStorefrontMenu(restaurant.id) : [];
  if (productSlug && !hasStorefrontProduct(categories, productSlug)) notFound();

  const homeHref = `/r/${slug}`;
  const topLinks = [{ href: homeHref, label: "Главная" }];
  if (isActive) topLinks.push({ href: "#menu", label: "Меню" });

  return (
    <StorefrontLayout
      cart={
        isActive
          ? {
              slug,
              products: categories.flatMap((category) => category.products),
            }
          : undefined
      }
      categories={categories.map(({ id, name }) => ({ id, label: name }))}
      footer={
        <AppFooter
          brandName={restaurant.name}
          description={null}
          homeHref={homeHref}
          links={topLinks}
          salesPoints={[]}
        />
      }
      header={{
        homeHref,
        phoneLabel: null,
        pizzeriaName: restaurant.name,
        topLinks,
      }}
      primaryColor={restaurant.primaryColor}
    >
      {isActive ? (
        <RestaurantMenu
          categories={categories}
          menuPath={homeHref}
          restaurantName={restaurant.name}
        />
      ) : (
        <>
          <h1 className="sr-only">Меню {restaurant.name}</h1>
          <EmptyState title="Ресторан временно не принимает заказы" />
        </>
      )}
    </StorefrontLayout>
  );
}
