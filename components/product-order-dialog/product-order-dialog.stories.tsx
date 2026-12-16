import { useDisclosure } from "@mantine/hooks";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, fn, waitFor, within } from "storybook/test";

import { ProductOrderDialog, type ProductOrderDetails } from "./";
import { RestaurantMenuProduct } from "../restaurant-menu/restaurant-menu-product";
import { AddToCartContext } from "../storefront-cart/add-to-cart";
import { Button } from "../ui/button";

const pizza = {
  id: "pepperoni",
  name: "Пепперони",
  imageUrl: "/menu/pepperoni.webp",
  description: "Пицца с пряной пепперони и томатным соусом.",
  baseComposition: "Пепперони, моцарелла, томатный соус.",
  discountPercent: 10,
  variants: [
    { id: "small", name: "25 см", weight: "410 г", price: 45_000 },
    { id: "medium", name: "30 см", weight: "560 г", price: 65_000 },
    { id: "large", name: "35 см", weight: "710 г", price: 79_000 },
  ],
  addons: [
    { id: "mozzarella", name: "Моцарелла", price: 7_950, imageUrl: null },
    { id: "jalapeno", name: "Халапеньо", price: 5_900, imageUrl: null },
    { id: "mushroom", name: "Шампиньоны", price: 6_900, imageUrl: null },
    { id: "olive", name: "Оливки", price: 5_900, imageUrl: null },
    { id: "basil", name: "Базилик", price: 4_000, imageUrl: null },
    { id: "pepperoni", name: "Пепперони", price: 9_000, imageUrl: null },
    { id: "chicken", name: "Цыплёнок", price: 8_000, imageUrl: null },
  ],
} satisfies ProductOrderDetails;

const meta = {
  title: "Storefront/ProductOrderDialog",
  component: ProductOrderDialog,
  decorators: [
    (Story) => (
      <AddToCartContext
        value={{
          busy: false,
          submit: async () => true,
        }}
      >
        <Story />
      </AddToCartContext>
    ),
  ],
  args: {
    opened: false,
    product: pizza,
    onClose: fn(),
    onSubmit: fn(async () => true),
  },
  render: function Render(args) {
    const [opened, { open, close }] = useDisclosure(args.opened);
    return (
      <>
        <Button className="self-start" onClick={open}>
          Выбрать товар
        </Button>
        <ProductOrderDialog
          {...args}
          onClose={() => {
            close();
            args.onClose();
          }}
          opened={opened}
        />
      </>
    );
  },
} satisfies Meta<typeof ProductOrderDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

async function findVisibleDialog(
  canvas: ReturnType<typeof within>,
  name: string
): Promise<HTMLElement> {
  const dialog = await canvas.findByRole("dialog", { name });
  await waitFor(() => expect(dialog).toBeVisible());
  return dialog;
}

export const Default: Story = {
  args: { opened: true },
};

export const Saving: Story = {
  args: { opened: true },
  decorators: [
    (Story) => (
      <AddToCartContext value={{ busy: true, submit: async () => true }}>
        <Story />
      </AddToCartContext>
    ),
  ],
  play: async ({ canvas }) => {
    const order = within(await findVisibleDialog(canvas, pizza.name));
    await expect(
      order.getByRole("button", { name: /В корзину за/ })
    ).toBeDisabled();
    await expect(
      order.getByRole("button", { name: /Моцарелла/ })
    ).toBeDisabled();
    await expect(order.getByRole("radio", { name: "30 см" })).toBeDisabled();
    await expect(
      order.getByRole("button", { name: "Закрыть диалог" })
    ).toBeEnabled();
  },
};

export const ConfiguresProduct: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const trigger = canvas.getByRole("button", { name: "Выбрать товар" });
    await userEvent.click(trigger);
    const dialog = await findVisibleDialog(canvas, pizza.name);
    const order = within(dialog);
    await expect(order.getByRole("img", { name: "Пепперони" })).toBeVisible();
    await expect(order.getByText(pizza.description)).toBeVisible();
    await expect(
      order.getByText(pizza.baseComposition, { exact: false })
    ).toBeVisible();
    const cartButton = await order.findByRole("button", {
      name: /В корзину за/,
    });
    await expect(cartButton).toBeVisible();
    await expect(cartButton).toBeEnabled();
    await expect(cartButton).toHaveAccessibleName(/^В корзину за 405\s₽$/);

    const variants = within(
      order.getByRole("radiogroup", { name: "Вариант продукта" })
    );
    await expect(variants.getByRole("radio", { name: "25 см" })).toBeChecked();
    for (const { name } of pizza.variants) {
      const variantText = variants.getByText(name);
      const labelBox = variantText.closest("label")?.getBoundingClientRect();
      const textBox = variantText.getBoundingClientRect();
      await expect(labelBox).toBeDefined();
      if (!labelBox) continue;
      await expect(
        Math.abs(
          labelBox.x + labelBox.width / 2 - (textBox.x + textBox.width / 2)
        )
      ).toBeLessThan(1);
      await expect(
        Math.abs(
          labelBox.y + labelBox.height / 2 - (textBox.y + textBox.height / 2)
        )
      ).toBeLessThan(1);
    }
    await userEvent.click(variants.getByText("30 см"));
    await expect(variants.getByRole("radio", { name: "30 см" })).toBeChecked();
    await expect(order.getByText("30 см · 560 г")).toBeVisible();
    await expect(cartButton).toHaveAccessibleName(/^В корзину за 585\s₽$/);

    const cheese = order.getByRole("button", { name: /Моцарелла/ });
    const pepper = order.getByRole("button", { name: /Халапеньо/ });
    await userEvent.click(cheese);
    await userEvent.click(pepper);
    await expect(cartButton).toHaveAccessibleName(/^В корзину за 723,50\s₽$/);
    await userEvent.click(cheese);
    await expect(cartButton).toHaveAccessibleName(/^В корзину за 644\s₽$/);
    await expect(args.onSubmit).not.toHaveBeenCalled();
    await userEvent.click(cartButton);
    await expect(args.onSubmit).toHaveBeenCalledTimes(1);
    await expect(args.onSubmit).toHaveBeenCalledWith({
      productId: pizza.id,
      variantId: "medium",
      addonIds: ["jalapeno"],
      quantity: 1,
    });
  },
};

export const EditMultipleItems: Story = {
  args: {
    opened: true,
    initialItem: {
      productId: pizza.id,
      variantId: "medium",
      addonIds: ["mozzarella"],
      quantity: 2,
    },
  },
  play: async ({ args, canvas, userEvent }) => {
    const order = within(await findVisibleDialog(canvas, pizza.name));
    const save = order.getByRole("button", { name: /Сохранить за/ });
    await expect(save).toHaveAccessibleName(/^Сохранить за 1\s329\s₽$/);
    await userEvent.click(order.getByRole("button", { name: /Халапеньо/ }));
    await expect(save).toHaveAccessibleName(/^Сохранить за 1\s447\s₽$/);
    await expect(args.onSubmit).not.toHaveBeenCalled();
    await userEvent.click(save);
    await expect(args.onSubmit).toHaveBeenCalledTimes(1);
    await expect(args.onSubmit).toHaveBeenCalledWith({
      productId: pizza.id,
      variantId: "medium",
      quantity: 2,
      addonIds: ["mozzarella", "jalapeno"],
    });
  },
};

export const WithoutOptions: Story = {
  args: {
    product: {
      id: "lemonade",
      name: "Лимонад",
      description: " \n ",
      variants: [{ id: "single", name: null, price: 21_500, weight: "330 мл" }],
    },
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Выбрать товар" })
    );
    const dialog = within(await findVisibleDialog(canvas, "Лимонад"));
    await expect(dialog.getByText("330 мл")).toBeVisible();
    await expect(dialog.getByText("Нет описания")).toHaveClass("text-muted");
    await expect(dialog.queryByRole("radiogroup")).not.toBeInTheDocument();
    await expect(dialog.queryByRole("group")).not.toBeInTheDocument();
    await expect(
      await dialog.findByRole("button", { name: /^В корзину за 215\s₽$/ })
    ).toBeVisible();
  },
};

export const DismissAndReopen: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const trigger = canvas.getByRole("button", { name: "Выбрать товар" });
    await userEvent.click(trigger);
    const dialog = await findVisibleDialog(canvas, pizza.name);
    const order = within(dialog);
    await userEvent.click(order.getByRole("button", { name: /Моцарелла/ }));
    await userEvent.keyboard("{Escape}");
    await waitFor(async () => {
      await expect(dialog).not.toBeInTheDocument();
      await expect(trigger).toHaveFocus();
    });
    await expect(args.onClose).toHaveBeenCalledTimes(1);

    await userEvent.click(trigger);
    const reopened = within(await findVisibleDialog(canvas, pizza.name));
    await expect(
      reopened.getByRole("button", { name: /Моцарелла/ })
    ).toHaveAttribute("aria-pressed", "false");
    await expect(
      await reopened.findByRole("button", { name: /^В корзину за 405\s₽$/ })
    ).toBeVisible();
  },
};

export const ScrollsInsideDialog: Story = {
  args: {
    opened: true,
    product: {
      ...pizza,
      addons: Array.from({ length: 18 }, (_, index) => ({
        id: `addon-${index + 1}`,
        name: `Добавка ${index + 1}`,
        price: 6_000,
        imageUrl: null,
      })),
    },
  },
  play: async ({ canvas }) => {
    const dialog = await findVisibleDialog(canvas, pizza.name);
    const order = within(dialog);
    const lastAddon = order.getByRole("button", { name: /Добавка 18/ });
    const scrollArea = Array.from(dialog.querySelectorAll("div")).find(
      (element) =>
        element.contains(lastAddon) &&
        getComputedStyle(element).overflowY === "auto" &&
        element.scrollHeight > element.clientHeight
    );
    await expect(scrollArea).toBeDefined();
    if (!scrollArea) return;

    const bounds = dialog.getBoundingClientRect();
    const scrollBounds = scrollArea.getBoundingClientRect();
    const cartButton = await order.findByRole("button", {
      name: /^В корзину за 405\s₽$/,
    });
    const close = order.getByRole("button", { name: "Закрыть диалог" });
    const scrollbarLeft =
      scrollBounds.right -
      Math.max(scrollArea.offsetWidth - scrollArea.clientWidth, 6);
    await expect(close.getBoundingClientRect().right).toBeLessThan(
      scrollbarLeft
    );
    const buttonTop = cartButton.getBoundingClientRect().top;
    await expect(scrollBounds.top - bounds.top).toBeGreaterThanOrEqual(8);
    await expect(bounds.right - scrollBounds.right).toBeGreaterThanOrEqual(7);
    await expect(scrollBounds.bottom).toBeLessThan(buttonTop);
    scrollArea.scrollTop = scrollArea.scrollHeight;
    await expect(lastAddon.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      scrollBounds.bottom
    );
    await expect(cartButton.getBoundingClientRect().top).toBe(buttonTop);
  },
};

export const FromMenu: Story = {
  render: function Render() {
    const [openedProduct, setOpenedProduct] = useState<string | null>(null);
    return (
      <div className="grid max-w-lg grid-cols-2 gap-3 pt-5">
        <RestaurantMenuProduct
          onClose={() => setOpenedProduct(null)}
          onOpen={() => setOpenedProduct(pizza.id)}
          opened={openedProduct === pizza.id}
          price={{ price: "от 405 ₽" }}
          product={{
            ...pizza,
            slug: "pepperoni",
            badge: null,
            addons: pizza.addons.map((addon) => ({ addon })),
          }}
        />
        <RestaurantMenuProduct
          onClose={() => setOpenedProduct(null)}
          onOpen={() => setOpenedProduct("lemonade")}
          opened={openedProduct === "lemonade"}
          price={{ price: "215 ₽" }}
          product={{
            id: "lemonade",
            slug: "lemonade",
            name: "Лимонад",
            badge: null,
            description: null,
            baseComposition: null,
            discountPercent: null,
            imageUrl: null,
            variants: [
              { id: "single", name: null, price: 21_500, weight: "330 мл" },
            ],
            addons: [],
          }}
        />
      </div>
    );
  },
  play: async ({ canvas, userEvent }) => {
    const [pizzaCard, lemonadeCard] = canvas.getAllByRole("article");
    const pizzaBounds = pizzaCard.getBoundingClientRect();
    const lemonadeBounds = lemonadeCard.getBoundingClientRect();
    await expect(lemonadeBounds.top).toBe(pizzaBounds.top);
    await expect(lemonadeBounds.left - pizzaBounds.right).toBeCloseTo(12, 0);

    await userEvent.click(
      canvas.getByRole("button", { name: /Выбрать Пепперони/ })
    );
    const dialog = within(await findVisibleDialog(canvas, pizza.name));
    await userEvent.click(dialog.getByRole("button", { name: /Халапеньо/ }));
    await expect(
      await dialog.findByRole("button", { name: /^В корзину за 464\s₽$/ })
    ).toBeVisible();
  },
};
