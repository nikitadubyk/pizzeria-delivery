import type { ProductVariantRequest } from "@/api-contracts";
import type { Prisma } from "@/app/generated/prisma/client";

import type { ProductVariantWrite } from "./types";

function normalizeVariant(variant: ProductVariantRequest, sortOrder: number) {
  return {
    name: variant.name ?? null,
    price: variant.price,
    weight: variant.weight ?? null,
    isAvailable: variant.isAvailable ?? true,
    sortOrder,
  };
}

export function prepareNewVariants(
  variants: readonly ProductVariantRequest[]
): ProductVariantWrite[] {
  return variants.map(normalizeVariant);
}

export function prepareVariantUpdates(
  variants: readonly ProductVariantRequest[]
): ProductVariantWrite[] {
  return variants.map((variant, index) => ({
    id: variant.id,
    ...normalizeVariant(variant, index),
  }));
}

export function variantChanges(
  restaurantId: string,
  variants: readonly ProductVariantWrite[]
) {
  const update: {
    where: { id: string };
    data: Omit<ProductVariantWrite, "id">;
  }[] = [];
  const create: Prisma.ProductVariantCreateWithoutProductInput[] = [];
  for (const { id, ...data } of variants) {
    if (id) update.push({ where: { id }, data });
    else
      create.push({ ...data, restaurant: { connect: { id: restaurantId } } });
  }
  return {
    deleteMany: update.length
      ? { id: { notIn: update.map(({ where }) => where.id) } }
      : {},
    update,
    create,
  };
}
