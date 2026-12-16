import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import { VerificationCostList } from ".";

const row = {
  restaurantId: "1",
  restaurantName: "Пицца у парка",
  slug: "park",
  month: "2026-11",
  sms: 12,
  flashCalls: 35,
  unresolved: 1,
  costKopecks: 6030,
  billableKopecks: 6030,
  unbilledKopecks: 2030,
};
const second = {
  ...row,
  restaurantId: "2",
  restaurantName: "Базилик",
  slug: "basil",
  unresolved: 0,
  unbilledKopecks: 0,
};
const pagination = { page: 1, limit: 10, total: 2, totalPages: 1 };
const meta = {
  title: "UI/VerificationCostList",
  component: VerificationCostList,
  decorators: [
    (Story) => (
      <div className="flex h-[36rem] flex-col">
        <Story />
      </div>
    ),
  ],
  args: {
    onPageChange: fn(),
    onInvoice: fn(),
    onHistory: fn(),
    onRestaurant: fn(),
    report: {
      items: [row, second],
      pagination,
      totals: {
        sms: 24,
        flashCalls: 70,
        unresolved: 1,
        costKopecks: 12060,
        billableKopecks: 12060,
        unbilledKopecks: 2030,
      },
    },
  },
} satisfies Meta<typeof VerificationCostList>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Overview: Story = {};
export const Restaurant: Story = {
  args: {
    onRestaurant: undefined,
    report: {
      items: [row],
      totals: row,
      pagination: { ...pagination, total: 1 },
    },
  },
};
export const Empty: Story = {
  args: {
    report: {
      items: [],
      totals: {
        sms: 0,
        flashCalls: 0,
        unresolved: 0,
        costKopecks: 0,
        billableKopecks: 0,
        unbilledKopecks: 0,
      },
      pagination: { ...pagination, total: 0, totalPages: 0 },
    },
  },
};
