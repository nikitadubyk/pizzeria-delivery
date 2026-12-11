import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RestaurantAdminProvider } from "@/components/admin/restaurant-auth-guard";
import { findPublicRestaurantBySlug } from "@/lib/prisma";
import { isRestaurantSlug } from "@/lib/validation/restaurant-slug";

export const metadata: Metadata = {
  title: "Админка ресторана | Pizzeria Delivery",
  robots: { index: false, follow: false },
};

export default async function RestaurantAdminLayout({
  children,
  params,
}: LayoutProps<"/r/[slug]/admin">) {
  const { slug } = await params;
  if (!isRestaurantSlug(slug)) notFound();

  const restaurant = await findPublicRestaurantBySlug(slug);
  if (!restaurant) notFound();

  return (
    <RestaurantAdminProvider restaurant={restaurant}>
      <div className="bg-surface text-text min-h-dvh">{children}</div>
    </RestaurantAdminProvider>
  );
}
