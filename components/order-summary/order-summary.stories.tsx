import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Form, Formik } from "formik";
import { expect, fn, waitFor } from "storybook/test";
import {
  EMPTY_CART,
  type CartDto,
  type CartLineDto,
} from "@/api-contracts/cart";
import { calculateLineTotal, calculateOrderTotal } from "@/lib/pricing";
import { OrderSummary } from ".";

function line(
  name: string,
  variantLabel: string,
  unitPrice: number,
  quantity = 1,
  addonNames: string[] = []
): CartLineDto {
  return {
    id: name,
    name,
    variantLabel,
    addonNames,
    item: {
      productId: name,
      variantId: variantLabel,
      addonIds: addonNames,
      quantity,
    },
    imageUrl: null,
    unitPrice,
    lineTotal: calculateLineTotal({ unitPrice, quantity }),
  };
}

const lines = [
  line("Пепперони", "35 см · 680 г", 119000, 1, ["Моцарелла"]),
  line("Четыре сыра", "30 см · 520 г", 99000),
  line("Барбекю с цыплёнком", "35 см · 720 г", 129000),
  line("Цезарь", "250 г", 65000),
  line("Домашний лимонад", "500 мл", 32000),
];
function makeCart(lines: CartLineDto[], discount = 0): CartDto {
  const totals = calculateOrderTotal(
    lines.map(({ unitPrice, item }) => ({
      unitPrice,
      quantity: item.quantity,
    })),
    27000
  );
  return {
    ...EMPTY_CART,
    ...totals,
    originalSubtotal: totals.subtotal + discount,
    discount,
    count: lines.reduce((sum, line) => sum + line.item.quantity, 0),
    lines,
  };
}

const cart = makeCart(lines);
const submit = fn();

const meta = {
  title: "Storefront/OrderSummary",
  component: OrderSummary,
  parameters: { layout: "fullscreen" },
  args: { cart, fulfillment: "delivery", disabled: false },
  render: (args) => (
    <div className="bg-surface-muted -m-6 flex min-h-screen justify-center px-3 py-6">
      <Formik initialValues={{ promoCode: "" }} onSubmit={async () => submit()}>
        <Form className="w-full max-w-[18.75rem]">
          <OrderSummary {...args} />
        </Form>
      </Formik>
    </div>
  ),
} satisfies Meta<typeof OrderSummary>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Delivery: Story = {
  play: async ({ canvas, userEvent }) => {
    await expect(
      canvas.getByRole("textbox", { name: "Промокод" })
    ).toBeDisabled();
    await expect(canvas.getByText(/270\s₽/)).toBeVisible();
    await expect(canvas.getByText(/4\s?710\s₽/)).toBeVisible();
    submit.mockClear();
    await userEvent.click(
      canvas.getByRole("button", { name: "Оформить заказ" })
    );
    await waitFor(() => expect(submit).toHaveBeenCalledOnce());
  },
};

export const Pickup: Story = {
  args: { fulfillment: "pickup", disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText("Доставка")).not.toBeInTheDocument();
    await expect(canvas.queryByText(/4\s?710\s₽/)).not.toBeInTheDocument();
    await expect(
      canvas.getByRole("button", { name: "Оформить заказ" })
    ).toBeDisabled();
  },
};

export const WithDiscount: Story = {
  args: {
    cart: makeCart(
      [
        line("Пицца с ветчиной и грибами", "35 см · 700 г", 95000, 2, [
          "Сырный бортик",
          "Моцарелла",
        ]),
        lines[4],
      ],
      15000
    ),
  },
};

export const Empty: Story = { args: { cart: EMPTY_CART } };
