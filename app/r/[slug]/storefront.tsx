import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { currentCustomer } from "@/app/api/customer-auth/session";
import { AppFooter } from "@/components/app-footer";
import { RestaurantMenu } from "@/components/restaurant-menu";
import { StorefrontLayout } from "@/components/storefront-layout";
import { EmptyState } from "@/components/ui";
import { getStorefrontMenu, hasStorefrontProduct } from "@/lib/storefront-menu";
import { storefrontAccess, storefrontHeader } from "./storefront-access";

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
  const access = await storefrontAccess(slug);
  const { restaurant, isActive, authEnabled } = access;
  const [categories, customer] = await Promise.all([
    isActive ? getStorefrontMenu(restaurant.id) : [],
    authEnabled ? currentCustomer(restaurant.id) : null,
  ]);
  if (productSlug && !hasStorefrontProduct(categories, productSlug)) notFound();

  const header = storefrontHeader(access, !!customer, "menu");

  return (
    <StorefrontLayout
      key={restaurant.id}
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
          homeHref={header.homeHref}
          links={header.topLinks}
          salesPoints={[]}
        />
      }
      header={header}
      primaryColor={restaurant.primaryColor}
    >
      {isActive ? (
        <RestaurantMenu
          categories={categories}
          menuPath={header.homeHref}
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
