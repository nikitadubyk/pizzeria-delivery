"use client";

import { getChangedFields } from "@/lib/changed-fields";
import { IconCategoryPlus, IconEdit } from "@tabler/icons-react";
import { Formik, type FormikHelpers } from "formik";

import { Button, Dialog, InputField, ToggleField } from "@/components/ui";
import {
  showErrorNotification,
  showSuccessNotification,
} from "@/components/ui/notification";
import {
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
} from "@/store/api/categories.api";
import { getApiErrorMessage } from "@/store/api/error";

import {
  categoryFormValidationSchema,
  getCategoryFormInitialValues,
} from "./config";
import type { CategoryFormDialogProps, CategoryFormValues } from "./types";

export function CategoryFormDialog({
  category,
  onClose,
  onCreated,
  opened,
}: CategoryFormDialogProps) {
  const [createCategory, { isLoading: isCreating }] =
    useCreateCategoryMutation();
  const [updateCategory, { isLoading: isUpdating }] =
    useUpdateCategoryMutation();
  const isEditing = category !== null;
  const isSaving = isCreating || isUpdating;

  const handleSubmit = async (
    values: CategoryFormValues,
    { resetForm }: FormikHelpers<CategoryFormValues>
  ) => {
    try {
      const data = {
        name: values.name.trim(),
        sortOrder: Number(values.sortOrder),
        isPublished: values.isPublished,
      };

      if (category) {
        const patch = getChangedFields(data, category);
        if (patch)
          await updateCategory({
            categoryId: category.id,
            data: patch,
          }).unwrap();
        showSuccessNotification({ message: "Категория обновлена" });
      } else {
        await createCategory(data).unwrap();
        showSuccessNotification({ message: "Категория создана" });
        onCreated();
      }

      resetForm();
      onClose();
    } catch (error) {
      showErrorNotification({
        message: getApiErrorMessage(error, "Не удалось сохранить категорию"),
      });
    }
  };

  return (
    <Formik
      enableReinitialize
      initialValues={getCategoryFormInitialValues(category)}
      onSubmit={handleSubmit}
      validationSchema={categoryFormValidationSchema}
    >
      {({ dirty, handleSubmit, isSubmitting, resetForm }) => {
        const pending = isSubmitting || isSaving;
        const handleClose = () => {
          if (pending) return;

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
                  {isEditing ? "Сохранить" : "Создать категорию"}
                </Button>
              </>
            }
            closeButtonProps={{ disabled: pending }}
            closeOnClickOutside={!pending}
            closeOnEscape={!pending}
            description={
              isEditing
                ? "Измените данные категории и сохраните изменения."
                : "Укажите название, положение в меню и видимость категории на витрине."
            }
            icon={
              isEditing ? (
                <IconEdit size={22} />
              ) : (
                <IconCategoryPlus size={22} />
              )
            }
            formProps={{ onSubmit: handleSubmit }}
            onClose={handleClose}
            opened={opened}
            preventInitialFocus
            title={isEditing ? "Редактировать категорию" : "Новая категория"}
          >
            <div className="gap-md grid">
              <InputField
                autoComplete="off"
                label="Название"
                name="name"
                placeholder="Например, Пицца"
              />
              <InputField
                description="Категории с меньшим значением отображаются выше"
                inputMode="numeric"
                label="Порядок"
                min={0}
                name="sortOrder"
                step={1}
                type="number"
              />
              <ToggleField
                description="Опубликованная категория доступна на витрине"
                label="Опубликована"
                name="isPublished"
              />
            </div>
          </Dialog>
        );
      }}
    </Formik>
  );
}
