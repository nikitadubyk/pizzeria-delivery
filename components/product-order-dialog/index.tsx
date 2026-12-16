"use client";

import { Image, Modal, SegmentedControl } from "@mantine/core";
import { useContext, useState } from "react";

import type { ProductDto, ProductVariantDto } from "@/api-contracts";
import type { CartItem } from "@/api-contracts/cart";
import { PRODUCT_IMAGE_PLACEHOLDER } from "@/lib/images/config";
import { formatKopecks } from "@/lib/money";
import { calculateProductLine } from "@/lib/pricing";
import { formatVariantLabel } from "@/lib/product-storefront";

import {
  ProductAddonPicker,
  type ProductAddonOption,
} from "../product-addon-picker";
import type { MenuProduct } from "../restaurant-menu/types";
import { AddToCartContext } from "../storefront-cart/add-to-cart";
import { dialogOverlayDefaults } from "../theme/dialog";
import { Button } from "../ui/button";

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

export function getOrderDetails(product: MenuProduct): ProductOrderDetails {
  return { ...product, addons: product.addons.map(({ addon }) => addon) };
}

type ProductOrderDialogProps = {
  product: ProductOrderDetails;
  initialItem?: CartItem;
  onSubmit?: (item: CartItem) => Promise<boolean>;
  opened: boolean;
  onClose: () => void;
};

export function ProductOrderDialog({
  opened,
  onClose,
  ...content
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
        <ProductOrderContent
          key={content.product.id}
          {...content}
          onClose={onClose}
        />
      </Modal.Content>
    </Modal.Root>
  );
}

function ProductOrderContent({
  product,
  initialItem,
  onSubmit,
  onClose,
}: Omit<ProductOrderDialogProps, "opened">) {
  const addToCart = useContext(AddToCartContext);
  const [variantId, setVariantId] = useState(
    initialItem?.variantId ?? product.variants[0]?.id
  );
  const [selectedIds, setSelectedIds] = useState<string[]>(
    initialItem?.addonIds ?? []
  );
  const quantity = initialItem?.quantity ?? 1;
  const variant =
    product.variants.find(({ id }) => id === variantId) ?? product.variants[0];
  const addons = product.addons ?? [];
  const selectedAddons = addons.filter(({ id }) => selectedIds.includes(id));
  const lineTotal = variant
    ? calculateProductLine(
        variant.price,
        product.discountPercent,
        selectedAddons,
        quantity
      ).lineTotal
    : null;
  const variantLabel = variant && formatVariantLabel(variant);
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
              disabled={addToCart?.busy}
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
            disabled={addToCart?.busy}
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
        {variant && lineTotal !== null && addToCart ? (
          <Button
            className="text-label-lg disabled:bg-primary! tabular-nums disabled:text-(--app-color-product-order-button-text)!"
            disabled={addToCart.busy}
            onClick={async () => {
              const item: CartItem = {
                productId: product.id,
                variantId: variant.id,
                addonIds: selectedIds,
                quantity,
              };
              if (await (onSubmit ?? addToCart.submit)(item)) onClose();
            }}
            fullWidth
            radius="xl"
            size="lg"
          >
            {initialItem ? "Сохранить за" : "В корзину за"}{" "}
            {formatKopecks(lineTotal)}
          </Button>
        ) : (
          <span className="text-muted text-label">Нет в наличии</span>
        )}
      </div>
    </div>
  );
}
