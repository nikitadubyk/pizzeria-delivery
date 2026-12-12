import type { Prisma } from "@/app/generated/prisma/client";

export const productAvailabilitySelect = {
  id: true,
  isAvailable: true,
  updatedAt: true,
} satisfies Prisma.ProductSelect;
export const productImageSelect = {
  id: true,
  restaurantId: true,
  imageKey: true,
  retiredImageKeys: true,
  imageRevision: true,
  imageUrl: true,
  updatedAt: true,
} satisfies Prisma.ProductSelect;
export const productListSelect = {
  ...productAvailabilitySelect,
  categoryId: true,
  name: true,
  baseComposition: true,
  imageUrl: true,
  variants: { select: { isAvailable: true } },
  category: { select: { id: true, name: true, isPublished: true } },
} satisfies Prisma.ProductSelect;
export const productDetailsSelect = {
  ...productListSelect,
  restaurantId: true,
  description: true,
  badge: true,
  discountPercent: true,
  imageRevision: true,
  sortOrder: true,
  createdAt: true,
  variants: {
    select: {
      id: true,
      name: true,
      weight: true,
      price: true,
      isAvailable: true,
      sortOrder: true,
    },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
  },
  removableIngredients: {
    select: {
      id: true,
      ingredientId: true,
      ingredient: { select: { id: true, name: true } },
    },
    orderBy: [{ id: "asc" }],
  },
  addons: {
    select: {
      id: true,
      addonId: true,
      addon: {
        select: {
          id: true,
          name: true,
          price: true,
          isAvailable: true,
        },
      },
    },
    orderBy: [{ id: "asc" }],
  },
} satisfies Prisma.ProductSelect;
