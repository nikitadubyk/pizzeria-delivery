import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useArgs } from "storybook/preview-api";
import { expect, fn, userEvent, within } from "storybook/test";
import { StorefrontTheme } from "@/components/storefront-layout/storefront-theme";
import { pizzeriaPalette } from "@/components/theme";
import { withStorefront } from "../../../.storybook/storefront";
import { MonthPicker, type AppMonthPickerProps } from ".";

const meta = {
  title: "UI/MonthPicker",
  component: MonthPicker,
  args: {
    label: "Месяц",
    placeholder: "Все месяцы",
    value: null,
    onChange: fn(),
  },
  render: function Render(args) {
    const [, updateArgs] = useArgs<AppMonthPickerProps>();
    return (
      <MonthPicker
        {...args}
        className="max-w-72"
        onChange={(value) => {
          args.onChange(value);
          updateArgs({ value });
        }}
      />
    );
  },
} satisfies Meta<typeof MonthPicker>;

export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Selected: Story = {
  args: { value: "2026-11" },
};
export const ClearSelection: Story = {
  args: { value: "2026-11" },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "Сбросить месяц" })
    );
    await expect(args.onChange).toHaveBeenCalledWith(null);
    await expect(await canvas.findByText("Все месяцы")).toBeVisible();
  },
};
export const Disabled: Story = { args: { disabled: true, value: "2026-11" } };
export const RestaurantBrand: Story = {
  args: { value: "2026-11" },
  decorators: [
    (Story) => (
      <StorefrontTheme className="max-w-72">
        <Story />
      </StorefrontTheme>
    ),
    withStorefront({ primaryColor: pizzeriaPalette.info[8] }),
  ],
};
