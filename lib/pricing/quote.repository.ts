import type { Restaurant } from "@/app/generated/prisma/client";
import { getRestaurantDb, type RestaurantDb } from "@/lib/prisma";
import type { OrderSelection } from "./quote-order";

export type PricingRestaurant = Pick<
  Restaurant,
  "id" | "status" | "deliveryPrice"
>;

export function findPricingRestaurant(id: string) {
  return getRestaurantDb(id).restaurant.findUnique({
    where: { id },
    select: { id: true, status: true, deliveryPrice: true },
  });
}

export function findOrderProducts(
  restaurantId: string,
  selections: Required<OrderSelection>[],
  db: Pick<RestaurantDb, "product"> = getRestaurantDb(restaurantId)
) {
  const productIds = [...new Set(selections.map((s) => s.productId))];
  const variantIds = [...new Set(selections.map((s) => s.variantId))];
  const addonIds = [...new Set(selections.flatMap((s) => s.addonIds))];
  return db.product.findMany({
    where: {
      id: { in: productIds },
      isAvailable: true,
      category: { isPublished: true },
    },
    select: {
      id: true,
      name: true,
      imageUrl: true,
      discountPercent: true,
      variants: {
        where: { id: { in: variantIds }, isAvailable: true },
        select: { id: true, name: true, weight: true, price: true },
      },
      addons: {
        where: { addonId: { in: addonIds }, addon: { isAvailable: true } },
        orderBy: { id: "asc" },
        select: { addon: { select: { id: true, name: true, price: true } } },
      },
    },
  });
}
