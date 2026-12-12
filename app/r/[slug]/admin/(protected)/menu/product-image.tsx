"use client";

import { Box } from "@mantine/core";
import { IconPhoto } from "@tabler/icons-react";

import type { ProductListItemDto } from "@/api-contracts";

export const ProductImage = ({ product }: { product: ProductListItemDto }) => (
  <div className="border-border bg-surface grid size-12 place-items-center overflow-hidden rounded-lg border">
    {product.imageUrl ? (
      <Box
        alt=""
        className="size-full object-cover"
        component="img"
        src={product.imageUrl}
      />
    ) : (
      <IconPhoto aria-hidden="true" className="text-muted" size={24} />
    )}
  </div>
);
