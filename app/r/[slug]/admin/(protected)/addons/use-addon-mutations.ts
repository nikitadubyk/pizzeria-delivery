"use client";

import type { AddonDto } from "@/api-contracts";
import type { AddonSaveRequest } from "@/lib/addon-form";
import {
  showErrorNotification,
  showSuccessNotification,
} from "@/components/ui/notification";
import {
  useCreateAddonMutation,
  useDeleteAddonMutation,
  useUpdateAddonAvailabilityMutation,
  useUpdateAddonMutation,
} from "@/store/api/addons.api";
import { getApiErrorMessage } from "@/store/api/error";

export function useAddonMutations() {
  const [createAddon, { isLoading: isCreating }] = useCreateAddonMutation();
  const [updateAddon, { isLoading: isUpdating }] = useUpdateAddonMutation();
  const [deleteAddon, { isLoading: isDeleting }] = useDeleteAddonMutation();
  const [updateAvailability, { isLoading: isUpdatingAvailability }] =
    useUpdateAddonAvailabilityMutation();

  const saveAddon = async (
    request: AddonSaveRequest
  ): Promise<AddonDto | null> => {
    try {
      return request.addonId === undefined
        ? await createAddon(request.data).unwrap()
        : await updateAddon(request).unwrap();
    } catch (error) {
      showErrorNotification({
        message: getApiErrorMessage(error, "Не удалось сохранить добавку"),
      });
      return null;
    }
  };

  const removeAddon = async (addonId: string): Promise<boolean> => {
    try {
      await deleteAddon({ addonId }).unwrap();
      showSuccessNotification({ message: "Добавка удалена" });
      return true;
    } catch (error) {
      showErrorNotification({
        message: getApiErrorMessage(error, "Не удалось удалить добавку"),
      });
      return false;
    }
  };

  const changeAvailability = async (
    addonId: string,
    isAvailable: boolean
  ): Promise<void> => {
    try {
      await updateAvailability({ addonId, data: { isAvailable } }).unwrap();
      showSuccessNotification({
        message: isAvailable ? "Добавка доступна" : "Добавка в стоп-листе",
      });
    } catch (error) {
      showErrorNotification({
        message: getApiErrorMessage(
          error,
          "Не удалось изменить доступность добавки"
        ),
      });
    }
  };

  return {
    saveAddon,
    removeAddon,
    changeAvailability,
    isSaving: isCreating || isUpdating,
    isDeleting,
    isUpdatingAvailability,
  };
}
