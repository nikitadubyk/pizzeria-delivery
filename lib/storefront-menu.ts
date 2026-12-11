import type { Prisma } from "@/app/generated/prisma/client";
import { getRestaurantDb } from "@/lib/prisma";

const availableVariant = {
  isAvailable: true,
} satisfies Prisma.ProductVariantWhereInput;

const visibleProduct = {
  isAvailable: true,
  variants: { some: availableVariant },
} satisfies Prisma.ProductWhereInput;

const categorySelect = {
  id: true,
  name: true,
  products: {
    where: visibleProduct,
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    select: {
      id: true,
      name: true,
      description: true,
      baseComposition: true,
      imageUrl: true,
      badge: true,
      discountPercent: true,
      variants: {
        where: availableVariant,
        orderBy: [{ price: "asc" }, { id: "asc" }],
        select: { price: true },
      },
    },
  },
} satisfies Prisma.CategorySelect;

export type StorefrontMenuCategory = Prisma.CategoryGetPayload<{
  select: typeof categorySelect;
}>;

export function getStorefrontMenu(
  restaurantId: string
): Promise<StorefrontMenuCategory[]> {
  return getRestaurantDb(restaurantId).category.findMany({
    where: {
      isPublished: true,
      restaurant: { status: "ACTIVE" },
      products: { some: visibleProduct },
    },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    select: categorySelect,
  });
}
