import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";
import {
  mockStorefrontRouter,
  withStorefront,
} from "../../.storybook/storefront";
import { StorefrontBody, StorefrontLayout } from "../storefront-layout";
import { RestaurantMenu } from "./";

const meta = {
  title: "Components/RestaurantMenu",
  component: RestaurantMenu,
  beforeEach: mockStorefrontRouter,
  args: { categories: [] },
  decorators: [
    (Story) => (
      <StorefrontLayout>
        <StorefrontBody>
          <Story />
        </StorefrontBody>
      </StorefrontLayout>
    ),
    withStorefront({ session: null }),
  ],
} satisfies Meta<typeof RestaurantMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Unpublished: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("heading", { level: 1, name: "Меню Nonna Pizza" })
    ).toBeInTheDocument();
    await expect(canvas.getByText("Меню пока не опубликовано")).toBeVisible();
    await expect(
      canvas.getByRole("link", { name: "На главную — Nonna Pizza" })
    ).toBeVisible();
  },
};
