"use client";

import { Image, Popover, UnstyledButton } from "@mantine/core";
import { IconTrash } from "@tabler/icons-react";
import { useMemo, useState } from "react";
import {
  getOrderDetails,
  ProductOrderDialog,
} from "@/components/product-order-dialog";
import { Button, CartLineItem, Slider } from "@/components/ui";
import {
  MAX_QUANTITY,
  type CartDto,
  type UpdateCartItem,
  type RemoveCartItems,
} from "@/api-contracts/cart";
import type { MenuProduct } from "@/components/restaurant-menu/types";
import { getChangedFields } from "@/lib/changed-fields";
import { joinStrings } from "@/lib/join-strings";
import { formatKopecks } from "@/lib/money";

type CartSliderProps = {
  opened: boolean;
  onClose: () => void;
  cart: CartDto;
  products: MenuProduct[];
  busy: boolean;
  onUpdate: (input: UpdateCartItem) => Promise<boolean>;
  onRemove: (input: RemoveCartItems) => Promise<boolean>;
};

const plural = new Intl.PluralRules("ru");
function formatCount(count: number) {
  const form = plural.select(count);
  return `${count} ${form === "one" ? "товар" : form === "few" ? "товара" : "товаров"}`;
}

const ClearCart = ({
  onClear,
  busy,
}: {
  onClear: () => void;
  busy: boolean;
}) => (
  <Popover position="bottom-start" withinPortal={false} trapFocus>
    <Popover.Target>
      <UnstyledButton
        disabled={busy}
        aria-label="Очистить корзину"
        className="text-muted bg-surface-muted hover:text-danger-active hover:bg-danger-soft focus-visible:outline-primary-active grid size-9 place-items-center rounded-full focus-visible:outline-2"
      >
        <IconTrash size={18} aria-hidden />
      </UnstyledButton>
    </Popover.Target>
    <Popover.Dropdown className="bg-background text-text border-border shadow-inverse/10 grid gap-3 rounded-xl shadow-lg">
      <p className="text-label">Удалить все товары?</p>
      <Button disabled={busy} variant="danger" size="sm" onClick={onClear}>
        Да, очистить
      </Button>
    </Popover.Dropdown>
  </Popover>
);

const EmptyCart = ({ onClose }: { onClose: () => void }) => (
  <section className="my-auto grid shrink-0 justify-items-center gap-6 px-5 py-6 text-center sm:gap-8">
    <Image
      alt=""
      src="/empty-cart.webp"
      fit="contain"
      className="aspect-square w-full max-w-[min(23rem,44dvh)]"
    />
    <div className="grid justify-items-center gap-2">
      <h3 className="text-h3">Пока тут пусто</h3>
      <p className="text-body text-muted max-w-64">
        Выберите пиццу в меню и добавьте любимые начинки.
      </p>
      <Button
        className="text-label-lg mt-3"
        size="lg"
        radius="xl"
        onClick={onClose}
      >
        Вернуться в меню
      </Button>
    </div>
  </section>
);

export function CartSlider({
  cart,
  opened,
  onClose,
  onUpdate,
  onRemove,
  products,
  busy,
}: CartSliderProps) {
  const editableProducts = useMemo(
    () =>
      new Map(
        products
          .filter(
            ({ variants, addons }) => variants.length > 1 || addons.length > 0
          )
          .map((product) => [product.id, product])
      ),
    [products]
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const { count, lines, total, discount, unavailable, deliveryPrice } = cart;
  const editingLine = editingId
    ? lines.find(({ id }) => id === editingId)
    : undefined;
  const editingProduct =
    editingLine && editableProducts.get(editingLine.item.productId);

  function changeQuantity(id: string, quantity: number) {
    return quantity
      ? onUpdate({ id, quantity })
      : onRemove({ target: "line", id });
  }
  return (
    <>
      <Slider
        opened={opened && !editingProduct}
        onClose={onClose}
        closeLabel="Закрыть корзину"
        title={
          count ? (
            <span aria-live="polite">
              {formatCount(count)} на {formatKopecks(total)}
            </span>
          ) : (
            "Корзина"
          )
        }
        headerAction={
          count ? (
            <ClearCart
              busy={busy}
              onClear={() => onRemove({ target: "all" })}
            />
          ) : null
        }
        footer={
          count ? (
            <div className="grid gap-4">
              {(discount > 0 || deliveryPrice > 0) && (
                <div className="text-body-sm grid gap-1 tabular-nums">
                  <div className="text-muted flex justify-between">
                    <span>{formatCount(count)}</span>
                    <span>{formatKopecks(cart.originalSubtotal)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="text-primary-ink flex justify-between">
                      <span>Скидка</span>
                      <span>−{formatKopecks(discount)}</span>
                    </div>
                  )}
                  {deliveryPrice > 0 && (
                    <div className="flex justify-between">
                      <span>Доставка</span>
                      <span>{formatKopecks(deliveryPrice)}</span>
                    </div>
                  )}
                </div>
              )}
              <div className="flex flex-wrap items-center gap-4">
                <div className="grid">
                  <span className="text-caption text-muted">Итого</span>
                  <strong className="text-h5 tabular-nums">
                    {formatKopecks(total)}
                  </strong>
                </div>
                <Button
                  className="text-label-lg disabled:bg-primary! disabled:text-primary-contrast! flex-auto"
                  radius="xl"
                  size="lg"
                  type="button"
                  disabled
                >
                  К оформлению
                </Button>
              </div>
            </div>
          ) : null
        }
      >
        {unavailable.length > 0 && (
          <div
            role="status"
            className="bg-surface-muted text-body-sm mx-4 rounded-xl p-3 sm:mx-6"
          >
            Некоторые позиции больше недоступны и не входят в итог.
            <UnstyledButton
              className="text-label text-primary-ink focus-visible:outline-primary-active mt-1 block hover:underline focus-visible:outline-2"
              disabled={busy}
              onClick={() => onRemove({ target: "unavailable" })}
            >
              Убрать недоступные
            </UnstyledButton>
          </div>
        )}
        {count ? (
          <div>
            {lines.map((line) => {
              const {
                item,
                id,
                name,
                imageUrl,
                variantLabel,
                addonNames,
                lineTotal,
              } = line;
              const addons = joinStrings(addonNames, ", ");
              const options = [variantLabel, addons && `+ ${addons}`]
                .filter(Boolean)
                .map((label) => ({ label }));
              return (
                <CartLineItem
                  key={id}
                  disabled={busy}
                  aria-label={name}
                  imageSrc={imageUrl}
                  title={name}
                  options={options}
                  price={formatKopecks(lineTotal)}
                  quantity={item.quantity}
                  maxQuantity={MAX_QUANTITY}
                  minQuantity={0}
                  onQuantityChange={(value) => changeQuantity(id, value)}
                  onRemove={() => changeQuantity(id, 0)}
                  removeLabel={`Удалить ${name} из корзины`}
                  onEdit={
                    editableProducts.has(item.productId)
                      ? () => setEditingId(id)
                      : undefined
                  }
                />
              );
            })}
          </div>
        ) : (
          <EmptyCart onClose={onClose} />
        )}
      </Slider>
      {editingLine && editingProduct && (
        <ProductOrderDialog
          opened
          product={getOrderDetails(editingProduct)}
          initialItem={editingLine.item}
          onClose={() => setEditingId(null)}
          onSubmit={async ({ variantId, addonIds }) => {
            const { id, item } = editingLine;
            const fields = getChangedFields(
              { variantId, addonIds: [...addonIds].sort() },
              { variantId: item.variantId, addonIds: [...item.addonIds].sort() }
            );
            return fields ? onUpdate({ id, ...fields }) : true;
          }}
        />
      )}
    </>
  );
}
