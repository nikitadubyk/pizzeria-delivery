import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useParams, usePathname } from "@storybook/nextjs-vite/navigation.mock";
import { expect, fn, within } from "storybook/test";
import { exampleLogo } from "../../.storybook/fixtures";
import {
  mockStorefrontRouter,
  withStorefront,
} from "../../.storybook/storefront";
import { AppHeader } from "./";

const meta = {
  title: "Components/AppHeader",
  component: AppHeader,
  args: {
    cartItemsCount: 0,
    onCartClick: fn(),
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
  },
  parameters: {
    layout: "fullscreen",
  },
  beforeEach: mockStorefrontRouter,
} satisfies Meta<typeof AppHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Вкусно Дома")).toBeVisible();
  },
};

export const SignedIn: Story = {
  decorators: [withStorefront({ session: { renewAfterMs: 3_600_000 } })],
  beforeEach: () => {
    useParams.mockReturnValue({ slug: "nonna" });
    usePathname.mockReturnValue("/r/nonna/checkout");
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "На главную — Nonna Pizza" })
    ).toHaveAttribute("href", "/r/nonna");
    await expect(
      canvas.getByRole("link", { name: "Мой профиль" })
    ).toHaveAttribute("href", "/r/nonna/profile");
    await expect(canvas.getByText("Меню", { selector: "a" })).toHaveAttribute(
      "href",
      "/r/nonna#menu"
    );
  },
};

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
  decorators: [withStorefront()],
  args: {
    logoImageSrc: exampleLogo,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByAltText("Логотип Nonna Pizza")).toBeVisible();
  },
};

export const BrandedHeader: Story = {
  decorators: [withStorefront()],
  args: {
    cartItemsCount: 1,
    cartTotal: 55_165,
  },
};
