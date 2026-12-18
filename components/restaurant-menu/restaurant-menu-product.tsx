"use client";

import { useStorefrontRouter } from "@/hooks/use-storefront-router";

import { ProductOrderDialog, getOrderDetails } from "../product-order-dialog";
import type {
  LinkedRestaurantMenuProductProps,
  RestaurantMenuProductProps,
} from "./types";
import { Card } from "../ui";

export function LinkedRestaurantMenuProduct({
  product,
  price,
}: LinkedRestaurantMenuProductProps) {
  const router = useStorefrontRouter();
  const destination = { productSlug: product.slug };

  return (
    <RestaurantMenuProduct
      opened={router.pathname === router.href(destination)}
      onOpen={() => router.push(destination)}
      onClose={() => router.back(destination)}
      price={price}
      product={product}
    />
  );
}

export function RestaurantMenuProduct({
  product,
  price,
  opened,
  onOpen,
  onClose,
}: RestaurantMenuProductProps) {
  return (
    <div>
      <Card
        actionLabel={`Выбрать ${product.name}, ${price.price}`}
        badge={product.badge}
        className="scroll-mt-(--storefront-scroll-offset)"
        id={`product-${product.id}`}
        imageLabel="Фото пока нет"
        imageSrc={product.imageUrl ?? undefined}
        onClick={onOpen}
        title={product.name}
        {...price}
      />
      <ProductOrderDialog
        onClose={onClose}
        opened={opened}
        product={getOrderDetails(product)}
      />
    </div>
  );
}
