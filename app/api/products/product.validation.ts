import {
  PRODUCT_BASE_COMPOSITION_MAX_LENGTH,
  PRODUCT_DESCRIPTION_MAX_LENGTH,
  PRODUCT_LIST_DEFAULT_LIMIT,
  PRODUCT_LIST_MAX_LIMIT,
  PRODUCT_MOVE_DIRECTIONS,
  PRODUCT_NAME_MAX_LENGTH,
  PRODUCT_SORT_ORDER_MAX,
  PRODUCT_VARIANT_NAME_MAX_LENGTH,
  PRODUCT_VARIANT_PRICE_MAX,
  PRODUCT_VARIANT_WEIGHT_MAX_LENGTH,
  PRODUCT_VARIANTS_MAX_COUNT,
  PRODUCT_INGREDIENTS_MAX_COUNT,
  PRODUCT_ADDONS_MAX_COUNT,
  type ProductMoveRequest,
} from "@/api-contracts";
import { createSearchPaginationSchema } from "@/app/api/common/list-query";
import {
  PRODUCT_VARIANTS_REQUIRED_MESSAGE,
  createSortOrderSchema,
  hasNamedProductVariants,
  hasUniqueIds,
  productBadgeSchema,
  productDiscountPercentSchema,
} from "@/lib/validation/catalog";
import * as yup from "yup";

const requiredIdSchema = (message: string) =>
  yup.string().trim().required(message);

const nullableTextSchema = (maxLength: number, message: string) =>
  yup
    .string()
    .typeError("Введите текст")
    .max(maxLength, message)
    .transform((value: unknown) =>
      typeof value === "string" ? value.trim() || null : value
    )
    .nullable();

const productFields = {
  categoryId: requiredIdSchema("Категория продукта обязательна"),
  name: yup
    .string()
    .trim()
    .max(
      PRODUCT_NAME_MAX_LENGTH,
      `Название продукта не должно превышать ${PRODUCT_NAME_MAX_LENGTH} символов`
    )
    .required("Название продукта обязательно"),
  description: nullableTextSchema(
    PRODUCT_DESCRIPTION_MAX_LENGTH,
    `Описание не должно превышать ${PRODUCT_DESCRIPTION_MAX_LENGTH} символов`
  ),
  baseComposition: nullableTextSchema(
    PRODUCT_BASE_COMPOSITION_MAX_LENGTH,
    `Базовый состав не должен превышать ${PRODUCT_BASE_COMPOSITION_MAX_LENGTH} символов`
  ),
  badge: productBadgeSchema,
  discountPercent: productDiscountPercentSchema.nullable(),
  sortOrder: createSortOrderSchema(PRODUCT_SORT_ORDER_MAX, "Порядок продукта"),
  isAvailable: yup.boolean().typeError("Укажите видимость продукта"),
};

const invalidVariantMessage = "Некорректный вариант продукта";

const productVariantSchema = yup
  .object({
    id: yup
      .string()
      .typeError("Укажите корректный идентификатор варианта")
      .transform((value: unknown) =>
        typeof value === "string" ? value.trim() : value
      )
      .optional(),
    name: nullableTextSchema(
      PRODUCT_VARIANT_NAME_MAX_LENGTH,
      `Название варианта не должно превышать ${PRODUCT_VARIANT_NAME_MAX_LENGTH} символов`
    ).optional(),
    price: yup
      .number()
      .typeError("Цена варианта должна быть числом")
      .integer("Цена варианта должна быть указана в копейках")
      .min(0, "Цена варианта не должна быть отрицательной")
      .max(
        PRODUCT_VARIANT_PRICE_MAX,
        `Цена варианта не должна превышать ${PRODUCT_VARIANT_PRICE_MAX} копеек`
      )
      .required("Цена варианта обязательна"),
    weight: nullableTextSchema(
      PRODUCT_VARIANT_WEIGHT_MAX_LENGTH,
      `Вес или объём не должен превышать ${PRODUCT_VARIANT_WEIGHT_MAX_LENGTH} символов`
    ).optional(),
    isAvailable: yup
      .boolean()
      .typeError("Укажите доступность варианта")
      .optional(),
  })
  .typeError(invalidVariantMessage)
  .required(invalidVariantMessage);

const productVariantsSchema = yup
  .array()
  .of(productVariantSchema)
  .typeError("Укажите варианты продукта списком")
  .min(1, PRODUCT_VARIANTS_REQUIRED_MESSAGE)
  .max(
    PRODUCT_VARIANTS_MAX_COUNT,
    `Нельзя добавить больше ${PRODUCT_VARIANTS_MAX_COUNT} вариантов`
  )
  .test(
    "named-multiple-variants",
    "Укажите название для каждого варианта, если их больше одного",
    (variants) =>
      Boolean(
        variants?.some((variant) => !productVariantSchema.isType(variant))
      ) || hasNamedProductVariants(variants)
  )
  .test(
    "unique-variant-ids",
    "Один и тот же вариант передан несколько раз",
    (variants) =>
      hasUniqueIds(
        variants?.flatMap((variant) => (variant?.id ? [variant.id] : []))
      )
  );

const productIngredientIdsSchema = yup
  .array()
  .of(requiredIdSchema("Укажите ингредиент"))
  .max(
    PRODUCT_INGREDIENTS_MAX_COUNT,
    `Нельзя выбрать больше ${PRODUCT_INGREDIENTS_MAX_COUNT} ингредиентов`
  )
  .test(
    "unique-ingredient-ids",
    "Один и тот же ингредиент выбран несколько раз",
    hasUniqueIds
  );

const productAddonIdsSchema = yup
  .array()
  .of(requiredIdSchema("Укажите добавку"))
  .max(
    PRODUCT_ADDONS_MAX_COUNT,
    `Нельзя выбрать больше ${PRODUCT_ADDONS_MAX_COUNT} добавок`
  )
  .test(
    "unique-addon-ids",
    "Одна и та же добавка выбрана несколько раз",
    hasUniqueIds
  );

export const productListQuerySchema = createSearchPaginationSchema({
  defaultLimit: PRODUCT_LIST_DEFAULT_LIMIT,
  maxLimit: PRODUCT_LIST_MAX_LIMIT,
}).shape({
  categoryId: yup.string().trim().optional(),
  groupByCategory: yup.boolean().optional(),
  isAvailable: productFields.isAvailable.optional(),
});

export const productPathParamsSchema = yup.object({
  productId: requiredIdSchema("Идентификатор продукта обязателен"),
});

export const moveProductRequestSchema: yup.ObjectSchema<ProductMoveRequest> =
  yup.object({
    direction: yup
      .mixed<ProductMoveRequest["direction"]>()
      .oneOf(PRODUCT_MOVE_DIRECTIONS, "Выберите направление перемещения")
      .required("Выберите направление перемещения"),
    neighborId: requiredIdSchema("Укажите соседний продукт"),
  });

export const updateProductAvailabilityRequestSchema = yup.object({
  isAvailable: productFields.isAvailable.required("Укажите видимость продукта"),
});

export const createProductRequestSchema = yup.object({
  ...productFields,
  description: productFields.description.optional(),
  baseComposition: productFields.baseComposition.optional(),
  sortOrder: productFields.sortOrder.optional(),
  isAvailable: productFields.isAvailable.optional(),
  variants: productVariantsSchema.required(PRODUCT_VARIANTS_REQUIRED_MESSAGE),
  removableIngredientIds: productIngredientIdsSchema.optional(),
  addonIds: productAddonIdsSchema.optional(),
});

export const updateProductRequestSchema = yup
  .object({
    categoryId: productFields.categoryId.optional(),
    name: productFields.name.optional(),
    description: productFields.description.optional(),
    baseComposition: productFields.baseComposition.optional(),
    badge: productFields.badge.optional(),
    discountPercent: productFields.discountPercent.optional(),
    sortOrder: productFields.sortOrder.optional(),
    isAvailable: productFields.isAvailable.optional(),
    variants: productVariantsSchema.optional(),
    removableIngredientIds: productIngredientIdsSchema.optional(),
    addonIds: productAddonIdsSchema.optional(),
  })
  .test(
    "at-least-one-field",
    "Передайте хотя бы одно поле для обновления",
    (value) => Object.values(value).some((field) => field !== undefined)
  );
