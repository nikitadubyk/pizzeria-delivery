import { useDisclosure } from "@mantine/hooks";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, waitFor, within } from "storybook/test";
import { Button } from "../button";
import { Slider } from ".";

const meta = {
  title: "UI/Slider",
  component: Slider,
  args: {
    title: "Доставка",
    opened: true,
    onClose: () => {},
    children: <p className="text-body px-6">Выберите адрес доставки</p>,
  },
  render: function Render(args) {
    const [opened, { open, close }] = useDisclosure(args.opened);
    return (
      <>
        <Button className="self-start" onClick={open}>
          Открыть панель
        </Button>
        <Slider {...args} opened={opened} onClose={close} />
      </>
    );
  },
} satisfies Meta<typeof Slider>;

export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Scrollable: Story = {
  args: {
    title: "Состав заказа",
    children: Array.from({ length: 30 }, (_, index) => (
      <p
        className="text-body border-border shrink-0 border-b px-6 py-4"
        key={index}
      >
        Позиция {index + 1}
      </p>
    )),
    footer: <p className="text-label-lg">Итого 30 товаров</p>,
  },
};
export const Keyboard: Story = {
  args: { opened: false },
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole("button", { name: "Открыть панель" });
    await userEvent.click(trigger);
    const dialog = await canvas.findByRole("dialog", { name: "Доставка" });
    await waitFor(() =>
      expect(
        within(dialog).getByRole("button", { name: "Закрыть панель" })
      ).toHaveFocus()
    );
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(trigger).toHaveFocus());
  },
};
