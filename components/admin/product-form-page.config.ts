import * as yup from "yup";

import {
  PRODUCT_ADDONS_MAX_COUNT,
  PRODUCT_BASE_COMPOSITION_MAX_LENGTH,
  PRODUCT_DESCRIPTION_MAX_LENGTH,
  PRODUCT_DISCOUNT_PERCENT_MAX,
  PRODUCT_NAME_MAX_LENGTH,
  PRODUCT_SORT_ORDER_MAX,
  PRODUCT_VARIANT_NAME_MAX_LENGTH,
  PRODUCT_VARIANT_PRICE_MAX,
  PRODUCT_VARIANT_WEIGHT_MAX_LENGTH,
  PRODUCT_VARIANTS_MAX_COUNT,
  type CreateProductRequest,
  type ProductDto,
} from "@/api-contracts";
import { formatKopecks, fromKopecks, toKopecks } from "@/lib/money";
import {
  PRODUCT_VARIANTS_REQUIRED_MESSAGE,
  createSortOrderSchema,
  hasNamedProductVariants,
  hasUniqueIds,
  productBadgeSchema,
  productDiscountPercentSchema,
} from "@/lib/validation/catalog";

import type {
  ProductFormValues,
  ProductVariantFormValues,
} from "./product-form-page.types";

const PRODUCT_VARIANT_PRICE_MAX_RUBLES = fromKopecks(PRODUCT_VARIANT_PRICE_MAX);

export const createEmptyProductVariant = (): ProductVariantFormValues => ({
  name: "",
  price: "",
  weight: "",
  isAvailable: true,
});

export const getProductFormInitialValues = (
  product: ProductDto | null,
  defaultCategoryId = ""
): ProductFormValues => ({
  badge: product?.badge ?? null,
  discountPercent: product?.discountPercent?.toString() ?? "",
  categoryId: product?.categoryId ?? defaultCategoryId,
  name: product?.name ?? "",
  description: product?.description ?? "",
  baseComposition: product?.baseComposition ?? "",
  addonIds: product?.addons.map(({ addonId }) => addonId) ?? [],
  sortOrder: product?.sortOrder ?? 0,
  isAvailable: product?.isAvailable ?? false,
  image: null,
  removeImage: false,
  variants: product?.variants.length
    ? product.variants.map((variant) => ({
        id: variant.id,
        name: variant.name ?? "",
        price: fromKopecks(variant.price),
        weight: variant.weight ?? "",
        isAvailable: variant.isAvailable,
      }))
    : [createEmptyProductVariant()],
});

export const getProductRequestData = (
  values: ProductFormValues,
  initialAvailability?: boolean
): CreateProductRequest => ({
  badge: values.badge,
  discountPercent: values.discountPercent.trim()
    ? Number(values.discountPercent)
    : null,
  categoryId: values.categoryId,
  name: values.name.trim(),
  description: values.description.trim() || null,
  baseComposition: values.baseComposition.trim() || null,
  addonIds: values.addonIds,
  sortOrder: Number(values.sortOrder),
  ...(values.isAvailable === initialAvailability
    ? {}
    : { isAvailable: values.isAvailable }),
  variants: values.variants.map((variant) => ({
    id: variant.id,
    name: variant.name.trim() || null,
    price: toKopecks(variant.price),
    weight: variant.weight.trim() || null,
    isAvailable: variant.isAvailable,
  })),
});

export const productFormValidationSchema: yup.ObjectSchema<ProductFormValues> =
  yup.object({
    badge: productBadgeSchema.defined(),
    discountPercent: yup
      .string()
      .trim()
      .ensure()
      .test(
        "discount-percent",
        `Укажите целое число от 1 до ${PRODUCT_DISCOUNT_PERCENT_MAX}`,
        (value) =>
          !value ||
          (/^\d+$/.test(value) &&
            productDiscountPercentSchema.isValidSync(Number(value)))
      ),
    categoryId: yup.string().trim().required("Выберите категорию"),
    name: yup
      .string()
      .trim()
      .max(
        PRODUCT_NAME_MAX_LENGTH,
        `Название не должно превышать ${PRODUCT_NAME_MAX_LENGTH} символов`
      )
      .required("Введите название продукта"),
    description: yup
      .string()
      .trim()
      .max(
        PRODUCT_DESCRIPTION_MAX_LENGTH,
        `Описание не должно превышать ${PRODUCT_DESCRIPTION_MAX_LENGTH} символов`
      )
      .ensure(),
    baseComposition: yup
      .string()
      .trim()
      .max(
        PRODUCT_BASE_COMPOSITION_MAX_LENGTH,
        `Состав не должен превышать ${PRODUCT_BASE_COMPOSITION_MAX_LENGTH} символов`
      )
      .ensure(),
    addonIds: yup
      .array()
      .of(yup.string().trim().required("Некорректная добавка"))
      .max(
        PRODUCT_ADDONS_MAX_COUNT,
        `Нельзя выбрать больше ${PRODUCT_ADDONS_MAX_COUNT} добавок`
      )
      .test("unique-addons", "Добавки не должны повторяться", hasUniqueIds)
      .required("Укажите доступные добавки"),
    sortOrder: createSortOrderSchema(PRODUCT_SORT_ORDER_MAX)
      .typeError("Введите целое число")
      .required("Введите порядок продукта"),
    isAvailable: yup.boolean().required("Укажите видимость продукта"),
    image: yup
      .mixed<File>()
      .nullable()
      .defined("Выберите изображение или оставьте поле пустым"),
    removeImage: yup
      .boolean()
      .required("Укажите, нужно ли удалить изображение"),
    variants: yup
      .array()
      .of(
        yup.object({
          id: yup.string().optional(),
          name: yup
            .string()
            .trim()
            .max(
              PRODUCT_VARIANT_NAME_MAX_LENGTH,
              `Название не должно превышать ${PRODUCT_VARIANT_NAME_MAX_LENGTH} символов`
            )
            .ensure(),
          price: yup
            .number()
            .typeError("Введите цену")
            .min(0, "Цена не должна быть отрицательной")
            .max(
              PRODUCT_VARIANT_PRICE_MAX_RUBLES,
              `Цена не должна превышать ${formatKopecks(PRODUCT_VARIANT_PRICE_MAX)}`
            )
            .required("Введите цену"),
          weight: yup
            .string()
            .trim()
            .max(
              PRODUCT_VARIANT_WEIGHT_MAX_LENGTH,
              `Вес или объём не должен превышать ${PRODUCT_VARIANT_WEIGHT_MAX_LENGTH} символов`
            )
            .ensure(),
          isAvailable: yup.boolean().required("Укажите доступность варианта"),
        })
      )
      .min(1, PRODUCT_VARIANTS_REQUIRED_MESSAGE)
      .max(
        PRODUCT_VARIANTS_MAX_COUNT,
        `Нельзя добавить больше ${PRODUCT_VARIANTS_MAX_COUNT} вариантов`
      )
      .test(
        "named-multiple-variants",
        "Укажите название для каждого варианта, если их больше одного",
        hasNamedProductVariants
      )
      .required(PRODUCT_VARIANTS_REQUIRED_MESSAGE),
  });
