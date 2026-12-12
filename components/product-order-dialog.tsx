"use client";

import { Image, Modal, SegmentedControl } from "@mantine/core";
import { useState } from "react";

import type { ProductDto, ProductVariantDto } from "@/api-contracts";
import { dialogOverlayDefaults } from "@/components/theme-dialog";
import { PRODUCT_IMAGE_PLACEHOLDER } from "@/lib/images/config";
import { formatKopecks } from "@/lib/money";
import { getDiscountedPrice } from "@/lib/price";

import {
  ProductAddonPicker,
  type ProductAddonOption,
} from "./product-addon-picker";
import { Button } from "./ui/button";

type ProductOrderVariant = Pick<
  ProductVariantDto,
  "id" | "name" | "weight" | "price"
>;

export type ProductOrderDetails = Pick<ProductDto, "id" | "name"> &
  Partial<
    Pick<
      ProductDto,
      "description" | "baseComposition" | "imageUrl" | "discountPercent"
    >
  > & {
    variants: readonly ProductOrderVariant[];
    addons?: readonly ProductAddonOption[];
  };

type ProductOrderDialogProps = {
  product: ProductOrderDetails;
  opened: boolean;
  onClose: () => void;
};

export function ProductOrderDialog({
  opened,
  onClose,
  product,
}: ProductOrderDialogProps) {
  return (
    <Modal.Root
      centered
      classNames={{
        inner: "inset-x-0",
        content:
          "bg-background text-text relative isolate max-h-[calc(100dvh-1.5rem)]! overflow-hidden!",
        close:
          "bg-background text-muted hover:bg-primary-soft hover:text-primary-ink focus-visible:outline-primary-active absolute top-3 right-6 z-10 size-10 cursor-pointer focus-visible:outline-2",
        title: "text-h3! wrap-break-word",
      }}
      onClose={onClose}
      opened={opened}
      radius="xl"
      size="56rem"
      xOffset="0.75rem"
      withinPortal={false}
      yOffset="0.75rem"
    >
      <Modal.Overlay {...dialogOverlayDefaults} />
      <Modal.Content>
        <Modal.CloseButton aria-label="Закрыть диалог" data-autofocus />
        <ProductOrderContent key={product.id} product={product} />
      </Modal.Content>
    </Modal.Root>
  );
}

function ProductOrderContent({
  product,
}: Pick<ProductOrderDialogProps, "product">) {
  const [variantId, setVariantId] = useState(product.variants[0]?.id);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const variant =
    product.variants.find(({ id }) => id === variantId) ?? product.variants[0];
  const addons = product.addons ?? [];
  const selectedAddons = addons.filter(({ id }) => selectedIds.includes(id));
  const total =
    getDiscountedPrice(variant?.price ?? 0, product.discountPercent) +
    selectedAddons.reduce((sum, { price }) => sum + price, 0);
  const variantLabel = [variant?.name, variant?.weight]
    .filter(Boolean)
    .join(" · ");
  const description = product.description?.trim();
  const composition = product.baseComposition?.trim();

  return (
    <div className="grid max-h-[calc(100dvh-1.5rem)] grid-rows-[minmax(0,1fr)_auto] md:h-[min(39rem,90dvh)] md:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)]">
      <div className="mt-3 mr-2 min-h-0 [scrollbar-width:thin] [scrollbar-color:var(--app-color-border)_transparent] overflow-y-auto overscroll-contain md:contents">
        <div className="bg-background border-border grid place-items-center px-6 pt-6 pb-4 md:row-span-2 md:border-r md:p-5">
          <Image
            alt={product.imageUrl ? product.name : ""}
            className="aspect-square w-full max-w-48 sm:max-w-56 md:max-w-[28rem]"
            fallbackSrc={PRODUCT_IMAGE_PLACEHOLDER}
            fit="contain"
            src={product.imageUrl || PRODUCT_IMAGE_PLACEHOLDER}
          />
        </div>
        <div className="grid min-w-0 auto-rows-max content-start gap-5 px-4 py-5 md:my-3 md:mr-2 md:min-h-0 md:[scrollbar-width:thin] md:[scrollbar-color:var(--app-color-border)_transparent] md:overflow-y-auto md:overscroll-contain md:pt-4 md:pr-4 md:pl-6">
          <div className="grid gap-2">
            <Modal.Title className="md:pr-10">{product.name}</Modal.Title>
            {variantLabel && (
              <p className="text-muted text-body-sm">{variantLabel}</p>
            )}
            {description && (
              <p className="text-body-sm wrap-break-word whitespace-pre-line">
                {description}
              </p>
            )}
            {composition && (
              <p className="text-body-sm wrap-break-word whitespace-pre-line">
                <strong>Состав:</strong> {composition}
              </p>
            )}
            {!description && !composition && (
              <p className="text-muted text-body-sm">Нет описания</p>
            )}
          </div>
          {product.variants.length > 1 && (
            <SegmentedControl
              aria-label="Вариант продукта"
              classNames={{
                root: "bg-surface-muted flex flex-wrap gap-1",
                control: "grid min-w-16",
                label:
                  "text-text text-label grid min-h-10 place-items-center px-2 py-1 text-center whitespace-normal data-[active]:text-text",
                innerLabel: "min-w-0 wrap-break-word",
                indicator: "bg-background",
              }}
              data={product.variants.map(({ id, name }, index) => ({
                label: name ?? `Вариант ${index + 1}`,
                value: id,
              }))}
              fullWidth
              onChange={setVariantId}
              radius="lg"
              value={variant?.id}
              withItemsBorders={false}
            />
          )}
          <ProductAddonPicker
            addons={addons}
            onChange={setSelectedIds}
            selectedIds={selectedIds}
          />
        </div>
      </div>
      <div
        aria-atomic="true"
        aria-live="polite"
        className="border-border bg-background flex min-h-16 items-center border-t px-4 py-3 md:px-6 md:py-4"
      >
        {variant ? (
          <Button
            className="text-label-lg tabular-nums disabled:bg-primary! disabled:text-(--app-color-product-order-button-text)!"
            disabled
            fullWidth
            radius="xl"
            size="lg"
          >
            В корзину за {formatKopecks(total)}
          </Button>
        ) : (
          <span className="text-muted text-label">Нет в наличии</span>
        )}
      </div>
    </div>
  );
}
