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
      slug: true,
      description: true,
      baseComposition: true,
      imageUrl: true,
      badge: true,
      discountPercent: true,
      variants: {
        where: availableVariant,
        orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
        select: { id: true, name: true, price: true, weight: true },
      },
      addons: {
        where: { addon: { isAvailable: true } },
        orderBy: [{ id: "asc" }],
        select: {
          addon: {
            select: { id: true, name: true, price: true, imageUrl: true },
          },
        },
      },
    },
  },
} satisfies Prisma.CategorySelect;

export type StorefrontMenuCategory = Prisma.CategoryGetPayload<{
  select: typeof categorySelect;
}>;

export function hasStorefrontProduct(
  categories: readonly StorefrontMenuCategory[],
  productSlug: string
): boolean {
  return categories.some(({ products }) =>
    products.some(({ slug }) => slug === productSlug)
  );
}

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
