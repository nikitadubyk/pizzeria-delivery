import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, within } from "storybook/test";
import { exampleLogo } from "../../.storybook/fixtures";
import { AppHeader } from "./";

const meta = {
  title: "Components/AppHeader",
  component: AppHeader,
  args: {
    cartItemsCount: 0,
    onCartClick: fn(),
    pizzeriaName: "Pizza Delivery",
  },
  argTypes: {
    cartItemsCount: {
      control: {
        min: 0,
        type: "number",
      },
    },
    logoImageSrc: {
      control: "text",
    },
    pizzeriaName: {
      control: "text",
    },
  },
  parameters: {
    layout: "fullscreen",
  },
} satisfies Meta<typeof AppHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithCartItems: Story = {
  args: {
    cartItemsCount: 3,
    cartTotal: 90_400,
  },
  play: async ({ canvas, userEvent, args }) => {
    const button = canvas.getByRole("button", { name: /Корзина, 904/ });
    await expect(within(button).getByText(/904/)).toBeInTheDocument();
    await expect(within(button).getByText("3")).toBeInTheDocument();
    await userEvent.click(button);
    await expect(args.onCartClick).toHaveBeenCalledOnce();
  },
};

export const FreeCart: Story = {
  args: { cartItemsCount: 1, cartTotal: 0 },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: /Корзина, 0\s₽/ })
    ).toBeVisible();
  },
};

export const Mobile: Story = {
  args: {
    cartItemsCount: 3,
    cartTotal: 90_400,
  },
  globals: {
    viewport: { value: "mobile2", isRotated: false },
  },
};

export const WithImageLogo: Story = {
  args: {
    logoImageAlt: "Логотип Nonna Pizza",
    logoImageSrc: exampleLogo,
    pizzeriaName: "Nonna Pizza",
  },
};

export const BrandedHeader: Story = {
  args: {
    cartItemsCount: 1,
    cartTotal: 55_165,
    pizzeriaName: "Nonna Pizza",
  },
};
