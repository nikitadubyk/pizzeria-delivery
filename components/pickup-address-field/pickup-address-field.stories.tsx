import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Form, Formik } from "formik";
import { expect, fn, waitFor } from "storybook/test";
import * as yup from "yup";
import { defaultFooterSalesPoints } from "@/components/app-footer/config";
import { Button } from "@/components/ui/button";
import { PickupAddressField, pickupPointIdSchema, type PickupPoint } from ".";

const first = { ...defaultFooterSalesPoints[0], id: "komsomolskaya" };
const second = { ...defaultFooterSalesPoints[1], id: "kalinina" };
const points = [first, second];

type StoryProps = {
  points: PickupPoint[];
  initialPointId: string | null;
  onSubmit: (id: string | null) => void;
  showSubmit?: boolean;
};

const meta = {
  title: "Storefront/PickupAddressField",
  parameters: { layout: "fullscreen" },
  args: { points: [first], initialPointId: null, onSubmit: fn() },
  render: ({ points, initialPointId, onSubmit, showSubmit }: StoryProps) => (
    <Formik
      enableReinitialize
      initialValues={{ pickupPointId: initialPointId }}
      validationSchema={yup.object({
        pickupPointId: pickupPointIdSchema(points),
      })}
      onSubmit={async ({ pickupPointId }) => onSubmit(pickupPointId)}
    >
      <Form className="grid w-full max-w-[54rem] gap-5">
        <PickupAddressField name="pickupPointId" points={points} />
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

export const Multiple: Story = { args: { points, initialPointId: first.id } };

export const Unavailable: Story = { args: { points: [] } };

export const SingleSelection: Story = {
  args: { showSubmit: true },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByText(first.address)).toBeVisible();
    await expect(canvas.queryByRole("radio")).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button", { name: "Продолжить" }));
    await waitFor(() => expect(args.onSubmit).toHaveBeenCalledWith(first.id));
  },
};

export const SwitchPoint: Story = {
  args: { points, showSubmit: true },
  play: async ({ canvas, userEvent, args }) => {
    const [firstCard, secondCard] = canvas.getAllByRole("radio");
    const submit = canvas.getByRole("button", { name: "Продолжить" });
    await expect(firstCard).not.toBeChecked();
    await expect(secondCard).not.toBeChecked();
    await userEvent.click(secondCard);
    await expect(secondCard).toBeChecked();
    await userEvent.click(submit);
    await waitFor(() =>
      expect(args.onSubmit).toHaveBeenLastCalledWith(second.id)
    );
    await userEvent.click(secondCard);
    await userEvent.keyboard("{ArrowLeft}");
    await expect(firstCard).toBeChecked();
    await expect(secondCard).not.toBeChecked();
    await userEvent.click(submit);
    await waitFor(() =>
      expect(args.onSubmit).toHaveBeenLastCalledWith(first.id)
    );
  },
};
