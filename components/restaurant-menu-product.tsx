"use client";

import { usePathname } from "next/navigation";

import { closeDialogUrl, openDialogUrl } from "@/lib/dialog-url";

import { ProductOrderDialog } from "./product-order-dialog";
import type {
  LinkedRestaurantMenuProductProps,
  RestaurantMenuProductProps,
} from "./types";
import { Card } from "./ui";

export function LinkedRestaurantMenuProduct({
  menuPath,
  product,
  price,
}: LinkedRestaurantMenuProductProps) {
  const pathname = usePathname();
  const productPath = `${menuPath}/product/${encodeURIComponent(product.slug)}`;

  return (
    <RestaurantMenuProduct
      opened={pathname === productPath}
      onOpen={() => openDialogUrl(productPath, menuPath)}
      onClose={() => closeDialogUrl(productPath, menuPath)}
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
        className="[&_button]:bg-surface-muted [&_button]:text-text scroll-mt-(--storefront-scroll-offset)"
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
        product={{
          ...product,
          addons: product.addons.map(({ addon }) => addon),
        }}
      />
    </div>
  );
}
