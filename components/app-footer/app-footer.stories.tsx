import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { exampleLogo } from "../../.storybook/fixtures";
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
  args: {
    brandName: "Вкусно Дома",
  },
  argTypes: {
    brandCaption: { control: "text" },
    brandImageAlt: { control: "text" },
    brandImageSrc: { control: "text" },
    brandName: { control: "text" },
    description: { control: "text" },
    developerHref: { control: "text" },
    developerName: { control: "text" },
    socialLinks: { control: "object" },
  },
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof AppFooter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const SingleSalesPoint: Story = {
  args: {
    brandName: "Тесто & Пламя",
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

export const WithImageBrand: Story = {
  args: {
    brandImageAlt: "Логотип Nonna Pizza",
    brandImageSrc: exampleLogo,
    brandName: "Nonna Pizza",
  },
};
