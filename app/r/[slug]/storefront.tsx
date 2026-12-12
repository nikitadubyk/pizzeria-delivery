import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Prisma } from "@/app/generated/prisma/client";
import { AppFooter } from "@/components/app-footer";
import { RestaurantMenu } from "@/components/restaurant-menu";
import { StorefrontLayout } from "@/components/storefront-layout";
import { EmptyState } from "@/components/ui";
import { findPublicRestaurantBySlug, getRestaurantDb } from "@/lib/prisma";
import { getStorefrontMenu, hasStorefrontProduct } from "@/lib/storefront-menu";
import { isRestaurantSlug } from "@/lib/validation/restaurant-slug";

import type { RestaurantStorefrontProps } from "./types";

export const storefrontMetadata: Metadata = {
  title: "Меню ресторана",
  description: "Актуальное меню ресторана с ценами и доступностью блюд.",
  robots: { index: false },
};

async function getStorefrontPrimaryColor(
  restaurantId: string
): Promise<string | null> {
  try {
    const settings = await getRestaurantDb(restaurantId).restaurant.findUnique({
      where: { id: restaurantId },
      select: { primaryColor: true },
    });
    return settings?.primaryColor ?? null;
  } catch (error) {
    // The color column is optional during the rollout of storefront branding.
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2022"
    ) {
      return null;
    }
    throw error;
  }
}

export async function RestaurantStorefront({
  slug,
  productSlug,
}: RestaurantStorefrontProps) {
  if (!isRestaurantSlug(slug)) notFound();

  const restaurant = await findPublicRestaurantBySlug(slug);
  if (!restaurant) notFound();

  const isActive = restaurant.status === "ACTIVE";
  const [primaryColor, categories] = await Promise.all([
    getStorefrontPrimaryColor(restaurant.id),
    isActive ? getStorefrontMenu(restaurant.id) : [],
  ]);
  if (productSlug && !hasStorefrontProduct(categories, productSlug)) notFound();

  const homeHref = `/r/${slug}`;
  const topLinks = [{ href: homeHref, label: "Главная" }];
  if (isActive) topLinks.push({ href: "#menu", label: "Меню" });

  return (
    <StorefrontLayout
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
      primaryColor={primaryColor}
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
