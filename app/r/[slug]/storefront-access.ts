import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { authHostAllowed } from "@/app/api/customer-auth/request";
import { storefrontSession } from "@/app/api/customer-auth/session";
import type { AppHeaderProps } from "@/components/app-header";
import { findPublicRestaurantBySlug } from "@/lib/prisma";
import { isRestaurantSlug } from "@/lib/validation/restaurant-slug";

export async function storefrontAccess(slug: string) {
  if (!isRestaurantSlug(slug)) notFound();

  const restaurant = await findPublicRestaurantBySlug(slug);
  if (!restaurant) notFound();

  const isActive = restaurant.status === "ACTIVE";
  const authEnabled =
    isActive && authHostAllowed(restaurant.id, (await headers()).get("host"));
  const getCustomerAuth = async () =>
    authEnabled
      ? { slug, session: await storefrontSession(restaurant.id) }
      : undefined;
  return { restaurant, isActive, getCustomerAuth };
}

export function storefrontHeader(
  { restaurant, isActive }: Awaited<ReturnType<typeof storefrontAccess>>,
  customerAuth: AppHeaderProps["customerAuth"],
  page: "menu" | "profile"
) {
  const { slug, name } = restaurant;
  const homeHref = `/r/${slug}`;
  const topLinks = [{ href: homeHref, label: "Главная" }];
  if (isActive)
    topLinks.push({
      href: page === "menu" ? "#menu" : homeHref + "#menu",
      label: "Меню",
    });
  return {
    homeHref,
    topLinks,
    pizzeriaName: name,
    phoneLabel: null,
    customerAuth,
  } satisfies AppHeaderProps;
}
