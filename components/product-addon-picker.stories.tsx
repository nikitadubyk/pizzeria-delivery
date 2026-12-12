import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, waitFor, within } from "storybook/test";
import { useArgs } from "storybook/preview-api";

import { PRODUCT_IMAGE_PLACEHOLDER } from "@/lib/images/config";
import { ProductAddonPicker } from "./product-addon-picker";

const addons = [
  { id: "mozzarella", name: "Моцарелла", price: 7_950, imageUrl: null },
  { id: "jalapeno", name: "Халапеньо", price: 5_900, imageUrl: null },
  { id: "basil", name: "Базилик", price: 4_000, imageUrl: null },
];

const meta = {
  title: "Storefront/ProductAddonPicker",
  component: ProductAddonPicker,
  args: { addons, selectedIds: [], onChange: fn() },
  render: function Render(args) {
    const [{ selectedIds }, updateArgs] = useArgs();
    return (
      <div className="w-full max-w-96">
        <ProductAddonPicker
          {...args}
          onChange={(nextIds) => {
            updateArgs({ selectedIds: nextIds });
            args.onChange(nextIds);
          }}
          selectedIds={selectedIds}
        />
      </div>
    );
  },
} satisfies Meta<typeof ProductAddonPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const MultiSelect: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const group = canvas.getByRole("group", { name: "Добавить по вкусу" });
    const cheese = canvas.getByRole("button", { name: /Моцарелла 79,50\s*₽/ });
    const pepper = canvas.getByRole("button", { name: /Халапеньо 59\s*₽/ });

    await expect(group).toContainElement(cheese);
    const buttons = within(group).getAllByRole("button");
    const first = cheese.getBoundingClientRect();
    const row = buttons
      .map((button) => button.getBoundingClientRect())
      .filter(({ top }) => Math.abs(top - first.top) < 1);
    const bounds = group.getBoundingClientRect();
    await expect(Math.abs(first.left - bounds.left)).toBeLessThan(1);
    await expect(
      Math.abs(row[row.length - 1].right - bounds.right)
    ).toBeLessThan(1);
    await expect(row[1].left - first.right).toBeGreaterThanOrEqual(11);
    await expect(cheese).toHaveAttribute("aria-pressed", "false");
    await expect(cheese.querySelector("img")).toHaveAttribute(
      "src",
      PRODUCT_IMAGE_PLACEHOLDER
    );
    const initialStyle = getComputedStyle(cheese);
    const initialBackground = initialStyle.backgroundColor;
    const initialBorder = initialStyle.borderColor;
    await userEvent.tab();
    await expect(cheese).toHaveFocus();
    await userEvent.keyboard("[Space]");
    await waitFor(() => expect(cheese).toHaveAttribute("aria-pressed", "true"));
    await expect(getComputedStyle(cheese).backgroundColor).toBe(
      initialBackground
    );
    await waitFor(() =>
      expect(getComputedStyle(cheese).borderColor).not.toBe(initialBorder)
    );

    await userEvent.click(pepper);
    await expect(args.onChange).toHaveBeenLastCalledWith([
      "mozzarella",
      "jalapeno",
    ]);
    await waitFor(() => expect(pepper).toHaveAttribute("aria-pressed", "true"));
    const price = within(pepper)
      .getByText(/59\s*₽/)
      .getBoundingClientRect();
    const icon = pepper.querySelector("svg")?.getBoundingClientRect();
    await expect(icon).toBeDefined();
    if (icon) {
      await expect(
        Math.abs(icon.y + icon.height / 2 - (price.y + price.height / 2))
      ).toBeLessThan(1);
    }
    await userEvent.click(cheese);
    await waitFor(() =>
      expect(cheese).toHaveAttribute("aria-pressed", "false")
    );
    await expect(pepper).toHaveAttribute("aria-pressed", "true");
    await expect(args.onChange).toHaveBeenLastCalledWith(["jalapeno"]);
  },
};

export const InitiallySelected: Story = {
  args: { selectedIds: ["mozzarella", "basil"] },
};

export const WithImages: Story = {
  args: {
    addons: [
      {
        id: "potatoes",
        name: "Картофель по-деревенски",
        price: 14_900,
        imageUrl: "/menu/country-potatoes.webp",
      },
      {
        id: "strips",
        name: "Куриные стрипсы",
        price: 19_900,
        imageUrl: "/menu/chicken-strips.webp",
      },
      {
        id: "basil",
        name: "Базилик",
        price: 4_000,
        imageUrl: "data:image/png;base64,broken",
      },
    ],
  },
  play: async ({ canvas }) => {
    const potatoes = canvas.getByRole("button", { name: /Картофель/ });
    await expect(potatoes.querySelector("img")).toHaveAttribute(
      "src",
      "/menu/country-potatoes.webp"
    );
    const basil = canvas.getByRole("button", { name: /Базилик/ });
    await waitFor(() =>
      expect(basil.querySelector("img")).toHaveAttribute(
        "src",
        PRODUCT_IMAGE_PLACEHOLDER
      )
    );
  },
};

export const Empty: Story = {
  args: { addons: [] },
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole("group", { name: "Добавить по вкусу" })
    ).not.toBeInTheDocument();
  },
};
