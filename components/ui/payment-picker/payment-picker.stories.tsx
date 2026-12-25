import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Form, Formik } from "formik";
import { expect, fn, waitFor } from "storybook/test";
import { PAYMENT_METHOD_OPTIONS } from "@/api-contracts/payments";
import { Button } from "../button";
import { PaymentPicker, type PaymentSelection } from ".";

type PaymentStoryProps = {
  initialPayment: PaymentSelection;
  onSubmit: (payment: PaymentSelection) => void;
  showSubmit?: boolean;
};

const meta = {
  title: "UI/PaymentPicker",
  parameters: { layout: "fullscreen" },
  args: { initialPayment: { method: "cash", changeFrom: "" }, onSubmit: fn() },
  render: ({ initialPayment, onSubmit, showSubmit }: PaymentStoryProps) => (
    <Formik
      enableReinitialize
      initialValues={{ payment: initialPayment }}
      onSubmit={async ({ payment }) => onSubmit(payment)}
    >
      <Form className="grid w-full max-w-96 gap-5">
        <PaymentPicker name="payment" />
        {showSubmit && (
          <Button type="submit" variant="dark">
            Подтвердить оплату
          </Button>
        )}
      </Form>
    </Formik>
  ),
} satisfies Meta<PaymentStoryProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithoutChange: Story = {
  args: { initialPayment: { method: "cash", changeFrom: null } },
};

export const CardOnReceipt: Story = {
  args: { initialPayment: { method: "card" } },
};

export const SwitchPayment: Story = {
  args: { showSubmit: true },
  play: async ({ canvas, userEvent, args }) => {
    for (const { label } of PAYMENT_METHOD_OPTIONS) {
      await expect(canvas.getByRole("radio", { name: label })).toBeVisible();
    }

    const submit = async (payment: PaymentSelection) => {
      await userEvent.click(
        canvas.getByRole("button", { name: "Подтвердить оплату" })
      );
      await waitFor(() =>
        expect(args.onSubmit).toHaveBeenLastCalledWith(payment)
      );
    };

    const amount = canvas.getByRole("textbox", {
      name: "С какой суммы нужна сдача?",
    });
    await userEvent.type(amount, "2000");
    await submit({ method: "cash", changeFrom: "2000" });

    await userEvent.click(canvas.getByText("Без сдачи"));
    await expect(amount).not.toBeInTheDocument();
    await submit({ method: "cash", changeFrom: null });

    await userEvent.click(canvas.getByText("Да"));
    await expect(canvas.getByRole("textbox")).toHaveValue("");
    await userEvent.type(canvas.getByRole("textbox"), "5000");
    const card = canvas.getByRole("radio", { name: "Картой при получении" });
    await userEvent.click(card);
    await expect(
      canvas.queryByText("Потребуется сдача?")
    ).not.toBeInTheDocument();
    await expect(canvas.queryByRole("textbox")).not.toBeInTheDocument();
    await submit({ method: "card" });

    await userEvent.click(card);
    await userEvent.keyboard("{ArrowLeft}");
    await expect(
      canvas.getByRole("radio", { name: "Наличными" })
    ).toBeChecked();
    await expect(canvas.getByRole("textbox")).toHaveValue("");
  },
};
