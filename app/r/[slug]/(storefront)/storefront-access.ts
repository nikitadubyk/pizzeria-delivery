import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { authHostAllowed } from "@/app/api/customer-auth/request";
import { currentCustomerSession } from "@/app/api/customer-auth/session";
import { storefrontRoot } from "@/config/routes";
import { findPublicRestaurantBySlug } from "@/lib/prisma";
import { isRestaurantSlug } from "@/lib/validation/restaurant-slug";

export const storefrontAccess = cache(async (slug: string) => {
  if (!isRestaurantSlug(slug)) notFound();

  const restaurant = await findPublicRestaurantBySlug(slug);
  if (!restaurant) notFound();

  const isActive = restaurant.status === "ACTIVE";
  const authEnabled =
    isActive && authHostAllowed(restaurant.id, (await headers()).get("host"));
  const session = authEnabled
    ? currentCustomerSession(restaurant.id)
    : Promise.resolve(undefined);
  return { restaurant, isActive, session };
});

export async function requireCustomer(slug: string) {
  const { restaurant, session } = await storefrontAccess(slug);
  if (!(await session)) redirect(storefrontRoot(slug));
  return restaurant.id;
}
