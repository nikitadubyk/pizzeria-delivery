"use client";

import { addonTags } from "@/store/api/entity-tags";
import { IconEdit, IconPlus } from "@tabler/icons-react";
import { Formik, type FormikHelpers } from "formik";
import { useState } from "react";
import type { AddonDto } from "@/api-contracts";
import { ImageDropzone } from "@/components/image-dropzone";
import {
  Button,
  Dialog,
  InputField,
  PriceInputField,
  showErrorNotification,
  showSuccessNotification,
  ToggleField,
} from "@/components/ui";
import {
  getAddonFormFields,
  getAddonSaveRequest,
  type AddonSaveBaseline,
} from "@/lib/addon-form";
import { uploadCatalogImage } from "@/lib/images/image-upload";
import { addonsApi, useRemoveAddonImageMutation } from "@/store/api/addons.api";
import { getApiErrorMessage } from "@/store/api/error";
import { useAppDispatch } from "@/store/hooks";
import { addonFormValidationSchema, getAddonFormInitialValues } from "./config";
import type { AddonFormDialogProps, AddonFormValues } from "./types";

export function AddonFormDialog({
  addon,
  opened,
  onClose,
  onCreated,
  onSave,
  isSaving,
}: AddonFormDialogProps) {
  const [savedMetadata, setSavedMetadata] = useState<{
    addon: AddonDto;
    baseline: AddonSaveBaseline;
  } | null>(null);
  const dispatch = useAppDispatch();
  const [removeAddonImage] = useRemoveAddonImageMutation();
  const currentAddon = savedMetadata?.addon ?? addon;

  const handleSubmit = async (
    values: AddonFormValues,
    { resetForm, setSubmitting }: FormikHelpers<AddonFormValues>
  ) => {
    let metadataSaved = false;
    try {
      const fields = getAddonFormFields(values);
      const request = getAddonSaveRequest(
        fields,
        savedMetadata?.baseline ?? addon
      );
      let saved = currentAddon;
      if (request) {
        saved = await onSave(request);
        if (!saved) return;
        metadataSaved = true;
        // Keep the submitted values as the baseline even if a concurrent edit
        // made the returned record differ from the open form.
        setSavedMetadata({
          addon: saved,
          baseline: { id: saved.id, ...fields },
        });
        if (!currentAddon) onCreated();
      }
      if (!saved) return;

      if (values.image) {
        await uploadCatalogImage({ addonId: saved.id }, { file: values.image });
        dispatch(addonsApi.util.invalidateTags([addonTags.item(saved.id)]));
      } else if (values.removeImageRevision !== null) {
        await removeAddonImage({
          addonId: saved.id,
          imageRevision: values.removeImageRevision,
        }).unwrap();
      }

      showSuccessNotification({
        message: addon ? "Добавка обновлена" : "Добавка создана",
      });
      setSavedMetadata(null);
      resetForm();
      onClose();
    } catch (error) {
      const message = getApiErrorMessage(
        error,
        error instanceof Error
          ? error.message
          : "Не удалось сохранить фото добавки"
      );
      showErrorNotification({
        message: metadataSaved
          ? `Данные добавки сохранены. ${message}`
          : message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Formik
      enableReinitialize
      initialValues={getAddonFormInitialValues(addon)}
      onSubmit={handleSubmit}
      validationSchema={addonFormValidationSchema}
    >
      {({
        dirty,
        handleSubmit,
        isSubmitting,
        resetForm,
        setFieldValue,
        values,
      }) => {
        const pending = isSubmitting || isSaving;
        const handleClose = () => {
          if (pending) return;
          setSavedMetadata(null);
          resetForm();
          onClose();
        };

        return (
          <Dialog
            actions={
              <>
                <Button
                  disabled={pending}
                  onClick={handleClose}
                  type="button"
                  variant="secondary"
                >
                  Отменить
                </Button>
                <Button
                  disabled={!dirty || pending}
                  loading={pending}
                  type="submit"
                >
                  {currentAddon ? "Сохранить" : "Создать добавку"}
                </Button>
              </>
            }
            closeButtonProps={{ disabled: pending }}
            closeOnClickOutside={!pending}
            closeOnEscape={!pending}
            description="Укажите название, цену и доступность платной добавки."
            icon={addon ? <IconEdit size={22} /> : <IconPlus size={22} />}
            formProps={{ onSubmit: handleSubmit }}
            onClose={handleClose}
            opened={opened}
            preventInitialFocus
            title={currentAddon ? "Редактировать добавку" : "Новая добавка"}
          >
            <div className="gap-md grid">
              <InputField
                autoComplete="off"
                disabled={pending}
                label="Название"
                name="name"
                placeholder="Например, Моцарелла"
              />
              <PriceInputField
                disabled={pending}
                label="Цена, ₽"
                name="price"
              />
              <ToggleField
                disabled={pending}
                label="Доступна для заказа"
                name="isAvailable"
              />
              <ImageDropzone
                currentImageUrl={
                  values.removeImageRevision !== null
                    ? null
                    : currentAddon?.imageUrl
                }
                disabled={pending}
                label="Фото добавки"
                onChange={(file) => {
                  void setFieldValue("image", file, false);
                  if (file)
                    void setFieldValue("removeImageRevision", null, false);
                }}
                onRemoveCurrentImage={() => {
                  void setFieldValue(
                    "removeImageRevision",
                    currentAddon?.imageRevision ?? null,
                    false
                  );
                }}
                value={values.image}
              />
            </div>
          </Dialog>
        );
      }}
    </Formik>
  );
}
