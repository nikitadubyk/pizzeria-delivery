import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Form, Formik } from "formik";
import { expect, fn, waitFor } from "storybook/test";
import * as yup from "yup";
import { Button } from "@/components/ui/button";
import {
  DeliveryAddressField,
  addressFormSchema,
  emptyDeliveryAddress,
  type DeliveryAddress,
} from ".";

const example: DeliveryAddress = {
  ...emptyDeliveryAddress,
  address: "ул. Лесная, д. 12, кв. 34",
  entrance: "2",
  floor: "5",
  intercom: "34К",
  comment: "Вход со двора",
};

type StoryProps = {
  city: string;
  initialAddress: DeliveryAddress;
  onSubmit: (address: DeliveryAddress) => void;
  showSubmit?: boolean;
};

const validationSchema = yup.object({ deliveryAddress: addressFormSchema });

const meta = {
  title: "Storefront/DeliveryAddressField",
  parameters: { layout: "fullscreen" },
  args: {
    city: "Горловка",
    initialAddress: emptyDeliveryAddress,
    onSubmit: fn(),
  },
  render: ({ city, initialAddress, onSubmit, showSubmit }: StoryProps) => (
    <Formik
      enableReinitialize
      initialValues={{ deliveryAddress: initialAddress }}
      validationSchema={validationSchema}
      onSubmit={async ({ deliveryAddress }) => onSubmit(deliveryAddress)}
    >
      <Form className="grid w-full max-w-[54rem] gap-5">
        <DeliveryAddressField city={city} name="deliveryAddress" />
        {showSubmit && (
          <Button className="justify-self-start" variant="dark" type="submit">
            Продолжить
          </Button>
        )}
      </Form>
    </Formik>
  ),
} satisfies Meta<StoryProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Filled: Story = { args: { initialAddress: example } };

export const Validation: Story = {
  args: { showSubmit: true },
  play: async ({ canvas, userEvent, args }) => {
    const next = canvas.getByRole("button", { name: "Продолжить" });
    const address = canvas.getByLabelText("Улица, дом и квартира");
    await expect(address).not.toBeRequired();
    await userEvent.click(next);
    await waitFor(() =>
      expect(args.onSubmit).toHaveBeenCalledWith(emptyDeliveryAddress)
    );

    await userEvent.type(address, "ул. Лесная");
    await userEvent.click(next);
    await expect(await canvas.findByText("Укажите номер дома")).toBeVisible();
    await expect(args.onSubmit).toHaveBeenCalledOnce();

    await userEvent.type(address, ", д. 12");
    await userEvent.click(next);
    await waitFor(() =>
      expect(args.onSubmit).toHaveBeenLastCalledWith({
        ...emptyDeliveryAddress,
        address: "ул. Лесная, д. 12",
      })
    );
  },
};

export const EditAddress: Story = {
  args: {
    initialAddress: { ...example, coordinates: [38, 48] },
    showSubmit: true,
  },
  play: async ({ canvas, userEvent, args }) => {
    const floor = canvas.getByLabelText("Этаж");
    await userEvent.clear(floor);
    await userEvent.type(floor, "6");
    await userEvent.clear(canvas.getByLabelText("Улица, дом и квартира"));
    await userEvent.click(canvas.getByRole("button", { name: "Продолжить" }));
    await waitFor(() =>
      expect(args.onSubmit).toHaveBeenCalledWith({
        ...example,
        address: "",
        floor: "6",
        coordinates: null,
      })
    );
  },
};
