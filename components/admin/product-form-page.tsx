"use client";

import { getChangedFields } from "@/lib/changed-fields";
import {
  IconArrowLeft,
  IconDeviceFloppy,
  IconPizza,
} from "@tabler/icons-react";
import { Form, Formik, type FormikHelpers, type FormikProps } from "formik";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef } from "react";

import {
  PRODUCT_ADDONS_MAX_COUNT,
  PRODUCT_BADGES,
  PRODUCT_BADGE_LABELS,
  type ProductDto,
} from "@/api-contracts";
import { Details } from "@/components/details";
import { ImageDropzone } from "@/components/image-dropzone";
import {
  Button,
  EmptyState,
  InputField,
  MultiSelectField,
  SelectField,
  TextareaField,
  ToggleField,
  Typography,
} from "@/components/ui";
import {
  showErrorNotification,
  showSuccessNotification,
} from "@/components/ui/notification";
import { useRestaurantAdmin } from "./restaurant-auth-guard";
import { useProductImageSave } from "@/hooks/use-product-image-save";
import { joinStrings } from "@/lib/join-strings";
import { formatKopecks } from "@/lib/money";
import { useGetAddonOptionsQuery } from "@/store/api/addons.api";
import { useGetCategoryOptionsQuery } from "@/store/api/categories.api";
import { getApiErrorMessage } from "@/store/api/error";
import {
  useCreateProductMutation,
  useGetProductQuery,
  useUpdateProductMutation,
} from "@/store/api/products.api";

import {
  getProductFormInitialValues,
  getProductRequestData,
  productFormValidationSchema,
} from "./config";
import type {
  ProductFormPageProps,
  ProductFormValues,
} from "./product-form-page.types";
import { ProductVariantFields } from "./product-variant-fields";

const productBadgeOptions = PRODUCT_BADGES.map((badge) => ({
  value: badge,
  label: PRODUCT_BADGE_LABELS[badge],
}));

export function ProductFormPage({ productId }: ProductFormPageProps) {
  const router = useRouter();
  const { routes } = useRestaurantAdmin();
  const isEditing = productId !== undefined;
  const formRef = useRef<FormikProps<ProductFormValues>>(null);
  const [createProduct, { isLoading: isCreating }] = useCreateProductMutation();
  const [updateProduct, { isLoading: isUpdating }] = useUpdateProductMutation();
  const { isSavingImage, saveProductImage, uploadProgress, uploadStage } =
    useProductImageSave();
  const {
    currentData: product,
    isError: isProductError,
    isFetching: isProductFetching,
    refetch: refetchProduct,
  } = useGetProductQuery(
    { productId: productId ?? "" },
    { skip: productId === undefined }
  );
  const {
    currentData: categoriesData,
    isError: isCategoriesError,
    isFetching: isCategoriesFetching,
    refetch: refetchCategories,
  } = useGetCategoryOptionsQuery();
  const {
    currentData: addonsData,
    isError: isAddonsError,
    isFetching: isAddonsFetching,
    refetch: refetchAddons,
  } = useGetAddonOptionsQuery();
  const categories = categoriesData ?? [];
  const addons = addonsData ?? [];
  const hasCategories = categories.length > 0;
  const hasData =
    categoriesData !== undefined &&
    addonsData !== undefined &&
    (!isEditing || product !== undefined);
  const categoryOptions = categories.map((category) => ({
    label: category.name,
    value: category.id,
  }));
  const addonOptions = addons.map((addon) => ({
    label: joinStrings(
      [
        addon.name,
        formatKopecks(addon.price),
        !addon.isAvailable && "в стоп-листе",
      ],
      " · "
    ),
    value: addon.id,
  }));
  const isFetching =
    isCategoriesFetching ||
    isAddonsFetching ||
    (isEditing && isProductFetching);
  const isError =
    isCategoriesError || isAddonsError || (isEditing && isProductError);
  const isSaving = isCreating || isUpdating || isSavingImage;

  const handleSubmit = async (
    values: ProductFormValues,
    helpers: FormikHelpers<ProductFormValues>
  ) => {
    if (!hasData || !hasCategories) return;

    let savedProduct: ProductDto | null = null;
    const data = getProductRequestData(values);
    try {
      if (product) {
        const initial = formRef.current!.initialValues;
        const patch = getChangedFields(data, getProductRequestData(initial));
        savedProduct = patch
          ? await updateProduct({ productId: product.id, data: patch }).unwrap()
          : product;
      } else {
        savedProduct = await createProduct(data).unwrap();
      }

      await saveProductImage({
        image: values.image,
        productId: savedProduct.id,
        removeImageRevision: values.removeImageRevision,
      });

      showSuccessNotification({
        message: product ? "Продукт обновлён" : "Продукт создан",
      });
      helpers.resetForm();
      router.push(routes.MENU);
    } catch (error) {
      const errorMessage = getApiErrorMessage(
        error,
        error instanceof Error ? error.message : "Не удалось сохранить продукт"
      );

      showErrorNotification({
        message:
          !product && savedProduct
            ? `Продукт создан без изображения. ${errorMessage}`
            : errorMessage,
      });

      // After a successful PATCH, retry only the failed image operation.
      if (product && savedProduct && savedProduct !== product) {
        const baseline = getProductFormInitialValues(savedProduct);
        helpers.resetForm({ values: baseline });
        await helpers.setValues(
          {
            ...baseline,
            image: values.image,
            removeImageRevision: values.removeImageRevision,
          },
          false
        );
      }
      if (!product && savedProduct) {
        router.replace(routes.menuEditProduct(savedProduct.id));
      }
    } finally {
      helpers.setSubmitting(false);
    }
  };

  const retry = () => {
    if (isCategoriesError) void refetchCategories();
    if (isAddonsError) void refetchAddons();
    if (isEditing && isProductError) void refetchProduct();
  };

  return (
    <section className="gap-lg grid content-start">
      <div className="gap-md flex flex-wrap items-end justify-between">
        <div>
          <Typography muted variant="eyebrow">
            Управление меню
          </Typography>
          <Typography variant="h1">
            {isEditing ? "Редактировать продукт" : "Новый продукт"}
          </Typography>
        </div>
        <Button
          disabled={isSaving}
          leftSection={<IconArrowLeft aria-hidden="true" size={18} />}
          onClick={() => router.push(routes.MENU)}
          type="button"
          variant="secondary"
        >
          К списку
        </Button>
      </div>

      <Details
        className="min-h-96 md:min-h-[32rem]"
        errorMessage="Не удалось загрузить данные формы"
        hasData={hasData}
        query={{ isError, isFetching, isLoading: !hasData && isFetching }}
        onRetry={retry}
      >
        {hasData ? (
          <Formik
            innerRef={formRef}
            key={productId ?? "new"}
            initialValues={getProductFormInitialValues(
              product ?? null,
              categories[0]?.id
            )}
            onSubmit={handleSubmit}
            validationSchema={productFormValidationSchema}
          >
            {({ dirty, isSubmitting, setFieldValue, values }) => {
              const pending = isSubmitting || isSaving;

              if (!hasCategories && !dirty) {
                return (
                  <EmptyState
                    action={
                      <Button component={Link} href={routes.CATEGORIES}>
                        Создать категорию
                      </Button>
                    }
                    icon={<IconPizza size={32} />}
                    title="Сначала добавьте категорию"
                    description="Каждый продукт должен относиться к категории меню."
                  />
                );
              }

              return (
                <Form
                  className="gap-lg border-border bg-background p-md sm:p-lg grid rounded-xl border"
                  noValidate
                >
                  <div className="gap-xl grid xl:grid-cols-[minmax(0,1fr)_minmax(20rem,26rem)]">
                    <div className="gap-md grid content-start">
                      <InputField
                        autoComplete="off"
                        disabled={pending}
                        label="Название"
                        name="name"
                        placeholder="Например, Маргарита"
                      />
                      <SelectField
                        allowDeselect={false}
                        data={categoryOptions}
                        description={
                          hasCategories
                            ? undefined
                            : "Добавьте категорию, чтобы сохранить продукт"
                        }
                        disabled={pending || !hasCategories}
                        searchable
                        label="Категория"
                        name="categoryId"
                        placeholder="Выберите категорию"
                      />
                      <div className="gap-md grid sm:grid-cols-2">
                        <SelectField
                          clearable
                          data={productBadgeOptions}
                          disabled={pending}
                          label="Бейдж на витрине"
                          name="badge"
                          placeholder="Без бейджа"
                        />
                        <InputField
                          autoComplete="off"
                          description="Применяется ко всем вариантам товара"
                          disabled={pending}
                          inputMode="numeric"
                          inputWrapperOrder={[
                            "label",
                            "input",
                            "description",
                            "error",
                          ]}
                          label="Скидка, %"
                          name="discountPercent"
                          placeholder="Без скидки"
                        />
                      </div>
                      <TextareaField
                        autosize
                        disabled={pending}
                        label="Описание"
                        maxRows={8}
                        minRows={3}
                        name="description"
                        placeholder="Короткое описание для меню"
                      />
                      <TextareaField
                        autosize
                        disabled={pending}
                        label="Базовый состав"
                        maxRows={8}
                        minRows={3}
                        name="baseComposition"
                        placeholder="Например, тесто, томатный соус, моцарелла"
                      />
                      <MultiSelectField
                        clearable
                        data={addonOptions}
                        description="Клиент сможет выбрать каждую добавку не более одного раза"
                        disabled={pending || addons.length === 0}
                        hidePickedOptions
                        label="Доступные добавки"
                        maxValues={PRODUCT_ADDONS_MAX_COUNT}
                        name="addonIds"
                        placeholder={
                          addons.length > 0
                            ? "Выберите добавки"
                            : "Сначала создайте добавки"
                        }
                        searchable
                      />
                      <ToggleField
                        description="Товар показывается в опубликованной категории, если доступен хотя бы один вариант."
                        disabled={pending}
                        label="Показывать на витрине"
                        name="isAvailable"
                      />
                    </div>

                    <div className="gap-sm grid content-start">
                      <ImageDropzone
                        currentImageUrl={
                          values.removeImageRevision !== null
                            ? null
                            : product?.imageUrl
                        }
                        disabled={pending}
                        label={
                          product?.imageUrl
                            ? "Изображение продукта"
                            : "Изображение"
                        }
                        loading={uploadStage !== null}
                        onChange={(file) => {
                          void setFieldValue("image", file);
                          if (file)
                            void setFieldValue("removeImageRevision", null);
                        }}
                        onRemoveCurrentImage={
                          product?.imageUrl
                            ? () => {
                                void setFieldValue("image", null);
                                void setFieldValue(
                                  "removeImageRevision",
                                  product.imageRevision
                                );
                              }
                            : undefined
                        }
                        value={values.image}
                      />
                      {uploadStage ? (
                        <Typography muted variant="caption">
                          {uploadStage}: {uploadProgress}%
                        </Typography>
                      ) : null}
                    </div>
                  </div>

                  <ProductVariantFields disabled={pending} />

                  <div className="gap-sm border-border pt-md flex flex-col-reverse border-t sm:flex-row sm:justify-end">
                    <Button
                      disabled={pending}
                      onClick={() => router.push(routes.MENU)}
                      type="button"
                      variant="secondary"
                    >
                      Отменить
                    </Button>
                    <Button
                      disabled={!dirty || pending || !hasCategories}
                      leftSection={
                        <IconDeviceFloppy aria-hidden="true" size={18} />
                      }
                      loading={pending}
                      type="submit"
                    >
                      {isEditing ? "Сохранить продукт" : "Создать продукт"}
                    </Button>
                  </div>
                </Form>
              );
            }}
          </Formik>
        ) : null}
      </Details>
    </section>
  );
}
