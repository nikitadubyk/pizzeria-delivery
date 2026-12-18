import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, fn, spyOn, waitFor, within } from "storybook/test";
import {
  EMPTY_CART as empty,
  type CartDto,
  type UpdateCartItem,
  type RemoveCartItems,
} from "@/api-contracts/cart";
import type { MenuProduct } from "@/components/restaurant-menu/types";
import { Button } from "@/components/ui/button";
import {
  mockStorefrontRouter,
  withStorefront,
} from "../../.storybook/storefront";
import { StorefrontCart } from "./";
import { AddToCartContext } from "./add-to-cart";
import { CartSlider } from "./cart-slider";

const pizza: MenuProduct = {
  id: "pepperoni",
  name: "Пепперони",
  slug: "pepperoni",
  imageUrl: "/menu/pepperoni.webp",
  baseComposition: null,
  description: null,
  badge: null,
  discountPercent: 15,
  variants: [
    { id: "small", name: "25 см", weight: "410 г", price: 50_000 },
    { id: "large", name: "35 см", weight: "680 г", price: 75_000 },
  ],
  addons: [
    {
      addon: { id: "cheese", name: "Моцарелла", price: 5_000, imageUrl: null },
    },
  ],
};

const filled: CartDto = {
  ...empty,
  count: 2,
  originalSubtotal: 76900,
  discount: 7500,
  subtotal: 69400,
  total: 69400,
  lines: [
    {
      id: "a",
      item: {
        productId: pizza.id,
        variantId: "small",
        addonIds: ["cheese"],
        quantity: 1,
      },
      name: pizza.name,
      imageUrl: pizza.imageUrl,
      variantLabel: "25 см · 410 г",
      addonNames: ["Моцарелла"],
      unitPrice: 47500,
      lineTotal: 47500,
    },
    {
      id: "b",
      item: {
        productId: "lemonade",
        variantId: "single",
        addonIds: [],
        quantity: 1,
      },
      name: "Лимонад",
      imageUrl: "/menu/lemonade.webp",
      variantLabel: "330 мл",
      addonNames: [],
      unitPrice: 21900,
      lineTotal: 21900,
    },
  ],
};
function Example({
  initial,
  busy,
  onCheckout,
  onUpdate,
  onRemove,
}: {
  initial: CartDto;
  busy: boolean;
  onCheckout: () => void;
  onUpdate: (input: UpdateCartItem) => void;
  onRemove: (input: RemoveCartItems) => void;
}) {
  const [opened, setOpened] = useState(true);
  const [cart, setCart] = useState(initial);
  return (
    <AddToCartContext
      value={{
        busy,
        submit: async () => true,
      }}
    >
      <Button className="self-start" onClick={() => setOpened(true)}>
        Корзина
      </Button>
      <CartSlider
        cart={cart}
        products={[pizza]}
        busy={busy}
        opened={opened}
        onClose={() => setOpened(false)}
        onCheckout={onCheckout}
        onUpdate={async (input) => {
          onUpdate(input);
          return true;
        }}
        onRemove={async (input) => {
          onRemove(input);
          if (input.target === "all") setCart(empty);
          if (input.target === "unavailable") setCart(filled);
          return true;
        }}
      />
    </AddToCartContext>
  );
}
const meta = {
  title: "Storefront/CartSlider",
  component: Example,
  args: {
    initial: filled,
    busy: false,
    onCheckout: fn(),
    onUpdate: fn(),
    onRemove: fn(),
  },
} satisfies Meta<typeof Example>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Filled: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "К оформлению" })
    );
    await expect(args.onCheckout).toHaveBeenCalledOnce();
  },
};
const withDelivery = { ...filled, deliveryPrice: 9900, total: 79300 };

export const Delivery: Story = {
  args: { initial: withDelivery },
  play: async ({ canvas }) => {
    const dialog = within(
      await canvas.findByRole("dialog", { name: /2 товара на 694/ })
    );
    await expect(dialog.getByText(/^694\s*₽$/)).toBeVisible();
    await expect(dialog.getByText(/−75/)).toBeVisible();
    await expect(dialog.queryByText("Доставка")).not.toBeInTheDocument();
  },
};

export const HeaderWithDelivery: Story = {
  args: { initial: withDelivery },
  beforeEach: mockStorefrontRouter,
  decorators: [withStorefront()],
  render: ({ initial }) => (
    <StorefrontCart initial={initial} products={[pizza]} filters={null}>
      {null}
    </StorefrontCart>
  ),
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: /Корзина, 694/ })
    ).toBeVisible();
  },
};

export const GuestCheckout: Story = {
  render: HeaderWithDelivery.render,
  decorators: [withStorefront({ session: null })],
  beforeEach: () => {
    mockStorefrontRouter();
    const fetch = window.fetch;
    const mock = spyOn(window, "fetch").mockImplementation((request, init) => {
      if (
        request instanceof Request &&
        new URL(request.url).pathname === "/api/cart/refresh"
      ) {
        return Promise.resolve(Response.json(filled));
      }
      return fetch(request, init);
    });
    return () => {
      mock.mockRestore();
    };
  },
  play: async ({ canvas, userEvent }) => {
    const cartButton = canvas.getByRole("button", { name: /Корзина, 694/ });
    await userEvent.click(cartButton);
    async function openLogin() {
      const checkout = await canvas.findByRole("button", {
        name: "К оформлению",
      });
      await waitFor(() => expect(checkout).toBeEnabled());
      await userEvent.click(checkout);
      const phone = await canvas.findByRole("textbox", {
        name: "Номер телефона",
      });
      await waitFor(() => expect(checkout).not.toBeInTheDocument());
      await expect(phone).toHaveFocus();
      await expect(phone).not.toHaveAttribute("aria-invalid", "true");
      return phone;
    }

    await openLogin();
    await userEvent.keyboard("{Escape}");
    const phone = await openLogin();
    await userEvent.type(phone, "912");
    await expect(phone).not.toHaveAttribute("aria-invalid", "true");
    await userEvent.tab();
    await expect(
      await canvas.findByText("Введите российский номер телефона")
    ).toBeVisible();
    await userEvent.click(
      canvas.getByRole("button", { name: "Закрыть диалог" })
    );
    const closeCart = await canvas.findByRole("button", {
      name: "Закрыть корзину",
    });
    await waitFor(() => expect(closeCart).toHaveFocus());
    await userEvent.click(closeCart);
    await waitFor(() => expect(cartButton).toHaveFocus());
  },
};

export const Saving: Story = {
  args: { busy: true },
  play: async ({ canvas }) => {
    const dialog = within(await canvas.findByRole("dialog"));
    await expect(
      dialog.getByRole("button", { name: "Очистить корзину" })
    ).toBeDisabled();
    for (const button of dialog.getAllByRole("button", {
      name: /Увеличить количество|Удалить|Изменить|К оформлению/,
    }))
      await expect(button).toBeDisabled();
  },
};
export const Empty: Story = {
  args: { initial: empty },
  play: async ({ canvas }) => {
    const dialog = within(
      await canvas.findByRole("dialog", { name: "Корзина" })
    );
    await waitFor(() =>
      expect(dialog.getByText("Пока тут пусто")).toBeVisible()
    );
    await expect(
      dialog.getByRole("button", { name: "Вернуться в меню" })
    ).toBeEnabled();
    await expect(dialog.queryByText("Итого")).not.toBeInTheDocument();
    await expect(
      dialog.queryByRole("button", { name: "Очистить корзину" })
    ).not.toBeInTheDocument();
  },
};

export const Unavailable: Story = {
  args: {
    initial: {
      ...filled,
      unavailable: [{ ...filled.lines[0].item, id: "c", variantId: "removed" }],
    },
  },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Убрать недоступные" })
    );
    await expect(args.onRemove).toHaveBeenCalledWith({ target: "unavailable" });
    await expect(
      canvas.queryByText(/больше недоступны/)
    ).not.toBeInTheDocument();
  },
};
const drink = filled.lines[1];
export const QuantityLimit: Story = {
  args: {
    initial: {
      ...empty,
      count: 99,
      lines: [
        { ...drink, item: { ...drink.item, quantity: 99 }, lineTotal: 2168100 },
      ],
      originalSubtotal: 2168100,
      subtotal: 2168100,
      total: 2168100,
    },
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("button", { name: "Увеличить количество" })
    ).toBeDisabled();
  },
};
export const ClearAndReturn: Story = {
  play: async ({ canvas, userEvent }) => {
    const dialog = await canvas.findByRole("dialog");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Очистить корзину" })
    );
    const confirm = await canvas.findByRole("button", { name: "Да, очистить" });
    await expect(dialog).toHaveAccessibleName(/2 товара на 694/);
    await userEvent.click(confirm);
    await userEvent.click(
      await canvas.findByRole("button", { name: "Вернуться в меню" })
    );
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    await userEvent.click(canvas.getByRole("button", { name: "Корзина" }));
    await waitFor(() =>
      expect(canvas.getByText("Пока тут пусто")).toBeVisible()
    );
  },
};

export const EditItem: Story = {
  play: async ({ canvas, args, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Изменить" })
    );
    const product = within(
      await canvas.findByRole("dialog", { name: pizza.name })
    );
    await expect(
      product.getByRole("button", { name: /Моцарелла/ })
    ).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(product.getByText("35 см"));
    await userEvent.click(
      await product.findByRole("button", { name: /Сохранить за 687,50/ })
    );
    await expect(args.onUpdate).toHaveBeenCalledWith({
      id: "a",
      variantId: "large",
    });
  },
};
export const UnchangedItem: Story = {
  play: async ({ canvas, args, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Изменить" })
    );
    const product = await canvas.findByRole("dialog", { name: pizza.name });
    const cheese = within(product).getByRole("button", { name: /Моцарелла/ });
    await userEvent.click(cheese);
    await userEvent.click(cheese);
    await userEvent.click(
      within(product).getByRole("button", { name: /Сохранить за/ })
    );
    await waitFor(() => expect(product).not.toBeInTheDocument());
    await expect(args.onUpdate).not.toHaveBeenCalled();
    const cart = await canvas.findByRole("dialog", { name: /2 товара на 694/ });
    await waitFor(() => expect(cart).toBeVisible());
  },
};
export const LongCart: Story = {
  args: {
    initial: {
      ...filled,
      count: 12,
      lines: Array.from({ length: 12 }, (_, index) => ({
        ...drink,
        id: String(index),
        name: "Лимонад №" + (index + 1),
      })),
      originalSubtotal: 262800,
      discount: 0,
      subtotal: 262800,
      total: 262800,
    },
  },
};
export const ChangeQuantity: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const dialog = await canvas.findByRole("dialog", {
      name: /2 товара на 694/,
    });
    await expect(
      within(dialog).queryByText("Добавить к заказу?")
    ).not.toBeInTheDocument();
    await waitFor(() => expect(within(dialog).getByText(/−75/)).toBeVisible());
    const line = within(
      await canvas.findByRole("article", { name: pizza.name })
    );
    await userEvent.click(
      line.getByRole("button", { name: "Увеличить количество" })
    );

    await expect(args.onUpdate).toHaveBeenCalledWith({ id: "a", quantity: 2 });
    await userEvent.click(line.getByRole("button", { name: /Удалить/ }));
    await expect(args.onRemove).toHaveBeenCalledWith({
      id: "a",
      target: "line",
    });
    await userEvent.click(
      line.getByRole("button", { name: "Уменьшить количество" })
    );
    await expect(args.onRemove).toHaveBeenLastCalledWith({
      id: "a",
      target: "line",
    });
    await expect(dialog).toHaveAccessibleName(/2 товара на 694/);
  },
};
