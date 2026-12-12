import { useDisclosure } from "@mantine/hooks";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, waitFor, within } from "storybook/test";

import type { AddonDto } from "@/api-contracts";
import { AddonFormDialog } from "@/app/r/[slug]/admin/(protected)/addons/addon-form-dialog";
import { restaurantClient } from "@/store/api/restaurant-auth.api";
import { Button } from "../ui/button";

const openedAddon: AddonDto = {
  id: "mozzarella",
  restaurantId: "storybook",
  name: "Моцарелла",
  price: 12_900,
  isAvailable: true,
  imageUrl: "/menu/margherita.webp",
  imageRevision: 7,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const meta = {
  title: "Admin/AddonFormDialog",
  component: AddonFormDialog,
  args: {
    addon: openedAddon,
    isSaving: false,
    opened: false,
    onClose: fn(),
    onCreated: fn(),
    onSave: fn(async () => null),
  },
  render: function Render(args) {
    const [opened, { open, close }] = useDisclosure(args.opened);
    return (
      <>
        <Button className="self-start" onClick={open}>
          Открыть добавку
        </Button>
        <AddonFormDialog
          {...args}
          opened={opened}
          onClose={() => {
            close();
            args.onClose();
          }}
        />
      </>
    );
  },
} satisfies Meta<typeof AddonFormDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PhotoOnlyWithStaleAvailability: Story = {
  beforeEach() {
    const originalAdapter = restaurantClient.defaults.adapter;
    restaurantClient.defaults.adapter = async (config) => {
      if (
        config.method !== "delete" ||
        config.url !== "/admin/addons/mozzarella/image" ||
        config.params?.imageRevision !== openedAddon.imageRevision
      ) {
        throw new Error("Expected an image-only request");
      }
      return {
        config,
        status: 200,
        statusText: "OK",
        headers: {},
        data: { ...openedAddon, imageUrl: null, isAvailable: false },
      };
    };
    return () => {
      restaurantClient.defaults.adapter = originalAdapter;
    };
  },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Открыть добавку" })
    );
    const dialog = await screen.findByRole("dialog", {
      name: "Редактировать добавку",
    });
    const form = within(dialog);
    await expect(
      form.getByRole("switch", { name: "Доступна для заказа" })
    ).toBeChecked();
    await userEvent.click(
      form.getByRole("button", { name: "Удалить изображение" })
    );
    await userEvent.click(form.getByRole("button", { name: "Сохранить" }));
    await waitFor(() => expect(args.onClose).toHaveBeenCalledTimes(1));
    await expect(args.onSave).not.toHaveBeenCalled();
  },
};
