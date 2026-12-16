import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Form, Formik } from "formik";
import * as yup from "yup";
import { Button } from "../button";
import { PinInputField } from "../fields";
import { PinInput } from ".";

const meta = {
  title: "UI/PinInput",
  component: PinInput,
  args: { length: 4 },
  parameters: { layout: "centered" },
} satisfies Meta<typeof PinInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FlashCall: Story = { args: { oneTimeCode: false } };
export const Sms: Story = { args: { length: 6 } };
export const WithError: Story = {
  args: { error: "Проверьте код", defaultValue: "0123" },
};
export const Disabled: Story = { args: { disabled: true } };
export const FormikField: Story = {
  render: () => (
    <Formik
      initialValues={{ code: "" }}
      validationSchema={yup.object({
        code: yup
          .string()
          .length(4, "Введите четыре цифры")
          .required("Введите код"),
      })}
      onSubmit={(_, helpers) => helpers.resetForm()}
    >
      <Form className="grid gap-4">
        <PinInputField name="code" />
        <Button type="submit">Проверить</Button>
      </Form>
    </Formik>
  ),
};
