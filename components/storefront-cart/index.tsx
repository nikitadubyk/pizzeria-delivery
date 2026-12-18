"use client";

import { useFocusReturn } from "@mantine/hooks";
import { useRef, useState, type ReactNode } from "react";
import type { CartDto } from "@/api-contracts/cart";
import { AppHeader } from "@/components/app-header";
import type { MenuProduct } from "@/components/restaurant-menu/types";
import { useStorefront } from "@/components/storefront-layout/storefront-context";
import { showErrorNotification } from "@/components/ui/notification";
import { useStorefrontRouter } from "@/hooks/use-storefront-router";
import { cartApi } from "@/store/api/cart.api";
import { getApiErrorMessage } from "@/store/api/error";
import { AddToCartContext } from "./add-to-cart";
import { CartSlider } from "./cart-slider";

type StorefrontCartProps = {
  initial: CartDto;
  products: MenuProduct[];
  filters: ReactNode;
  children: ReactNode;
};

export function StorefrontCart({
  initial,
  products,
  filters,
  children,
}: StorefrontCartProps) {
  const router = useStorefrontRouter();
  const { slug, customerAuth } = useStorefront();
  const [panel, setPanel] = useState<"cart" | "login" | null>(null);
  useFocusReturn({ opened: panel !== null });
  const [cart, setCart] = useState(initial);
  const [addItem] = cartApi.useAddItemMutation();
  const [updateItem] = cartApi.useUpdateItemMutation();
  const [removeItems] = cartApi.useRemoveItemsMutation();
  const [refresh] = cartApi.useRefreshMutation();
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);

  if (!slug) throw new Error("StorefrontCart requires a restaurant");

  function goToCheckout() {
    setPanel(null);
    router.push("checkout");
  }

  function checkout() {
    if (customerAuth?.session) goToCheckout();
    else setPanel("login");
  }

  async function apply(send: () => Promise<CartDto>) {
    if (sending.current) return false;
    sending.current = true;
    setBusy(true);
    try {
      setCart(await send());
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
        cartItemsCount={cart.count}
        cartTotal={cart.subtotal}
        loginRequest={
          panel === "login"
            ? {
                onCancel: () => setPanel("cart"),
                onSuccess: goToCheckout,
              }
            : undefined
        }
        onCartClick={() => {
          setPanel("cart");
          void apply(() => refresh({ slug }).unwrap());
        }}
      >
        {filters}
      </AppHeader>
      <AddToCartContext
        value={{
          busy,
          submit: (input) => apply(() => addItem({ slug, input }).unwrap()),
        }}
      >
        {children}
        <CartSlider
          cart={cart}
          products={products}
          opened={panel === "cart"}
          returnFocus={false}
          onClose={() => setPanel(null)}
          onCheckout={customerAuth ? checkout : undefined}
          busy={busy}
          onUpdate={(input) =>
            apply(() => updateItem({ slug, input }).unwrap())
          }
          onRemove={(input) =>
            apply(() => removeItems({ slug, input }).unwrap())
          }
        />
      </AddToCartContext>
    </>
  );
}
