import type { Prisma } from "@/app/generated/prisma/client";

export const productInclude = {
  category: { select: { id: true, name: true, isPublished: true } },
  variants: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }] },
  removableIngredients: {
    include: { ingredient: { select: { id: true, name: true } } },
    orderBy: [{ id: "asc" }],
  },
  addons: {
    include: {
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
} satisfies Prisma.ProductInclude;
