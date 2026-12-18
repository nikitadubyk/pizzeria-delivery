import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useParams, usePathname } from "@storybook/nextjs-vite/navigation.mock";
import { expect } from "storybook/test";

import { exampleLogo } from "../../.storybook/fixtures";
import {
  mockStorefrontRouter,
  withStorefront,
} from "../../.storybook/storefront";
import { AppFooter } from "./";

const meta = {
  title: "Components/AppFooter",
  component: AppFooter,
  decorators: [
    (Story) => (
      <div className="-m-6">
        <Story />
      </div>
    ),
  ],
  argTypes: {
    brandCaption: { control: "text" },
    brandImageAlt: { control: "text" },
    brandImageSrc: { control: "text" },
    description: { control: "text" },
    developerHref: { control: "text" },
    developerName: { control: "text" },
    socialLinks: { control: "object" },
  },
  parameters: { layout: "fullscreen" },
  beforeEach: mockStorefrontRouter,
} satisfies Meta<typeof AppFooter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "На главную — Вкусно Дома" })
    ).toHaveAttribute("href", "/");
  },
};

export const SingleSalesPoint: Story = {
  decorators: [withStorefront({ name: "Тесто & Пламя", slug: "testo-plamya" })],
  args: {
    salesPoints: [
      {
        address: "ул. Пекарская, 7",
        hours: "Ежедневно с 10:00 до 23:00",
        name: "Флагманская пиццерия",
        phone: "+7 800 555-35-35",
      },
    ],
  },
};

export const Mobile: Story = {
  globals: { viewport: { value: "mobile2", isRotated: false } },
};

export const SuspendedRestaurant: Story = {
  decorators: [withStorefront({ isActive: false })],
  beforeEach: () => {
    usePathname.mockReturnValue("/r/nonna");
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "Главная" })).toHaveAttribute(
      "href",
      "/r/nonna"
    );
    await expect(
      canvas.queryByRole("link", { name: "Меню" })
    ).not.toBeInTheDocument();
  },
};

export const WithImageBrand: Story = {
  decorators: [withStorefront()],
  beforeEach: () => {
    useParams.mockReturnValue({ slug: "nonna" });
    usePathname.mockReturnValue("/r/nonna/product/margherita");
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "На главную — Nonna Pizza" })
    ).toHaveAttribute("href", "/r/nonna");
    await expect(canvas.getByText("Nonna Pizza")).toBeVisible();
    await expect(canvas.getByText(/© .*Nonna Pizza/)).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Меню" })).toHaveAttribute(
      "href",
      "#menu"
    );
  },
  args: {
    brandImageAlt: "Логотип Nonna Pizza",
    brandImageSrc: exampleLogo,
  },
};
