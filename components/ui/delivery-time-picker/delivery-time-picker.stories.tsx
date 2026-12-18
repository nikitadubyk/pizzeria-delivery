import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Formik, Form } from "formik";
import { useState } from "react";
import { expect, fn } from "storybook/test";
import * as yup from "yup";
import { getDeliveryDays, type DeliverySchedule } from "@/lib/delivery-time";
import { deliveryTimeSchema } from "@/lib/validation/delivery-time";
import { Button } from "../button";
import { DeliveryTimeField } from "../fields";
import { DeliveryTimePicker } from ".";

const daily = [{ open: "09:00", close: "23:00" }];
const schedule: DeliverySchedule = {
  timeZone: "Europe/Moscow",
  hours: {
    0: daily,
    1: daily,
    2: daily,
    3: daily,
    4: daily,
    5: daily,
    6: daily,
  },
  intervalMinutes: 15,
  leadMinutes: 30,
};

const meta = {
  title: "UI/DeliveryTimePicker",
  component: DeliveryTimePicker,
  args: { schedule, value: "", onChange: fn() },
  render: function Render(args) {
    const [value, setValue] = useState(
      () =>
        args.value ||
        getDeliveryDays(args.schedule)
          .find((day) => day.slots.length)
          ?.slots[0].start.toISOString() ||
        ""
    );
    return (
      <DeliveryTimePicker
        {...args}
        value={value}
        onChange={(next) => {
          setValue(next);
          args.onChange(next);
        }}
      />
    );
  },
} satisfies Meta<typeof DeliveryTimePicker>;

export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};

export const ExpiredSelection: Story = {
  args: { value: "2000-01-01T00:00:00.000Z" },
  play: async ({ canvas, userEvent, args }) => {
    await expect(await canvas.findByRole("alert")).toBeVisible();
    const [nearest] = canvas.getAllByRole("button", { pressed: false });
    await userEvent.click(nearest);
    await expect(args.onChange).toHaveBeenCalledOnce();
    await expect(nearest).toHaveAttribute("aria-pressed", "true");
    await expect(canvas.queryByRole("alert")).not.toBeInTheDocument();
  },
};

const split = [
  { open: "10:00", close: "14:00" },
  { open: "16:00", close: "22:00" },
];
export const HourlyWithBreaks: Story = {
  args: {
    schedule: {
      ...schedule,
      intervalMinutes: 60,
      hours: { 1: split, 2: split, 3: split, 4: split, 5: split },
    },
  },
};
export const Closed: Story = { args: { schedule: { ...schedule, hours: {} } } };

export const FormikField: Story = {
  render: ({ schedule, onChange }) => (
    <Formik
      initialValues={{ deliveryTime: "" }}
      validationSchema={yup.object({
        deliveryTime: deliveryTimeSchema(schedule),
      })}
      onSubmit={({ deliveryTime }) => onChange(deliveryTime)}
    >
      <Form className="grid justify-items-start gap-5">
        <div className="w-full">
          <DeliveryTimeField name="deliveryTime" schedule={schedule} />
        </div>
        <Button type="submit">Подтвердить время</Button>
      </Form>
    </Formik>
  ),
};
