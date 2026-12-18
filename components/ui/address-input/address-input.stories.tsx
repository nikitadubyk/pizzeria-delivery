import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Formik, Form } from "formik";
import { useState } from "react";
import { expect, fn } from "storybook/test";
import * as yup from "yup";
import { deliveryAddressSchema } from "@/lib/validation/delivery-address";
import { AddressInput } from ".";
import { AddressInputField } from "../fields";

const previousAddress = "ул Примерная, д 1";
const meta = {
  title: "UI/AddressInput",
  component: AddressInput,
  args: { value: "", city: "Горловка", onChange: fn() },
  decorators: [
    (Story) => (
      <div className="w-full max-w-[28rem]">
        <Story />
      </div>
    ),
  ],
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    return (
      <AddressInput
        {...args}
        value={value}
        onChange={(text, coordinates) => {
          setValue(text);
          args.onChange(text, coordinates);
        }}
      />
    );
  },
} satisfies Meta<typeof AddressInput>;

export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Prefilled: Story = {
  args: { value: previousAddress },
  play: async ({ canvas, args }) => {
    await expect(canvas.getByLabelText("Адрес доставки")).toHaveValue(
      previousAddress
    );
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};
export const FormikField: Story = {
  args: { value: previousAddress },
  render: ({ value, city, onChange }) => (
    <Formik
      initialValues={{ address: value }}
      validationSchema={yup.object({ address: deliveryAddressSchema })}
      onSubmit={fn()}
    >
      <Form>
        <AddressInputField name="address" city={city} onChange={onChange} />
      </Form>
    </Formik>
  ),
};
