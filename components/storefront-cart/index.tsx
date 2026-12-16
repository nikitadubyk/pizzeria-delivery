"use client";

import { useDisclosure } from "@mantine/hooks";
import { useRef, useState, type ReactNode } from "react";
import {
  cartEntries,
  EMPTY_CART,
  type CartDto,
  type CartEntry,
} from "@/api-contracts/cart";
import { AppHeader, type AppHeaderProps } from "@/components/app-header";
import type { MenuProduct } from "@/components/restaurant-menu/types";
import { showErrorNotification } from "@/components/ui/notification";
import { cartApi } from "@/store/api/cart.api";
import { getApiErrorMessage } from "@/store/api/error";
import { AddToCartContext } from "./add-to-cart";
import { CartSlider } from "./cart-slider";

type StorefrontCartProps = {
  slug: string;
  products: MenuProduct[];
  header: AppHeaderProps;
  children: ReactNode;
};

export function StorefrontCart({
  slug,
  products,
  header,
  children,
}: StorefrontCartProps) {
  const [opened, { open, close }] = useDisclosure(false);
  const [cart, setCart] = useState(EMPTY_CART);
  const [addItem] = cartApi.useAddItemMutation();
  const [updateItem] = cartApi.useUpdateItemMutation();
  const [removeItems] = cartApi.useRemoveItemsMutation();
  const [refresh] = cartApi.useRefreshMutation();
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);

  async function apply(send: (items: CartEntry[]) => Promise<CartDto>) {
    if (sending.current) return false;
    sending.current = true;
    setBusy(true);
    try {
      setCart(await send(cartEntries(cart)));
      return true;
    } catch (error) {
      showErrorNotification({
        message: getApiErrorMessage(
          error,
          "Не удалось обновить корзину. Повторите попытку."
        ),
      });
      return false;
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  return (
    <>
      <AppHeader
        {...header}
        cartItemsCount={cart.count}
        cartTotal={cart.total}
        onCartClick={() => {
          open();
          if (cart.lines.length || cart.unavailable.length)
            void apply((items) => refresh({ slug, items }).unwrap());
        }}
      />
      <AddToCartContext
        value={{
          busy,
          submit: (input) =>
            apply((items) => addItem({ slug, items, input }).unwrap()),
        }}
      >
        {children}
        <CartSlider
          cart={cart}
          products={products}
          opened={opened}
          onClose={close}
          busy={busy}
          onUpdate={(input) =>
            apply((items) => updateItem({ slug, items, input }).unwrap())
          }
          onRemove={(input) =>
            apply((items) => removeItems({ slug, items, input }).unwrap())
          }
        />
      </AddToCartContext>
    </>
  );
}
