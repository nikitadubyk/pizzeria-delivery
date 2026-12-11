"use client";

import { IconPlus, IconTrash } from "@tabler/icons-react";
import { FieldArray, useFormikContext } from "formik";

import {
  PRODUCT_VARIANT_NAME_MAX_LENGTH,
  PRODUCT_VARIANT_WEIGHT_MAX_LENGTH,
  PRODUCT_VARIANTS_MAX_COUNT,
} from "@/api-contracts";
import {
  Button,
  InputField,
  PriceInputField,
  ToggleField,
  Typography,
} from "@/components/ui";

import { createEmptyProductVariant } from "./product-form-page.config";
import type { ProductFormValues } from "./product-form-page.types";

type ProductVariantFieldsProps = {
  disabled: boolean;
};

export function ProductVariantFields({ disabled }: ProductVariantFieldsProps) {
  const { errors, values } = useFormikContext<ProductFormValues>();

  return (
    <div className="gap-md border-border pt-lg grid border-t">
      <div>
        <Typography variant="h3">Варианты продукта</Typography>
        <Typography muted variant="bodySm">
          Укажите хотя бы один вариант с ценой. Для единственного варианта
          название можно оставить пустым.
        </Typography>
      </div>

      <FieldArray name="variants">
        {({ push, remove }) => (
          <div className="gap-md grid">
            {values.variants.map((variant, index) => (
              <div
                className="gap-md border-border bg-surface p-md grid rounded-lg border lg:grid-cols-2 lg:items-start xl:grid-cols-[minmax(10rem,1fr)_minmax(9rem,0.7fr)_minmax(10rem,1fr)_auto]"
                key={variant.id ?? `new-${index}`}
              >
                <InputField
                  autoComplete="off"
                  disabled={disabled}
                  label="Название варианта"
                  maxLength={PRODUCT_VARIANT_NAME_MAX_LENGTH}
                  name={`variants.${index}.name`}
                  placeholder="Например, 30 см"
                />
                <PriceInputField
                  disabled={disabled}
                  label={
                    values.discountPercent ? "Цена до скидки, ₽" : "Цена, ₽"
                  }
                  name={`variants.${index}.price`}
                />
                <InputField
                  autoComplete="off"
                  disabled={disabled}
                  label="Вес / объём"
                  maxLength={PRODUCT_VARIANT_WEIGHT_MAX_LENGTH}
                  name={`variants.${index}.weight`}
                  placeholder="Например, 520 г или 500 мл"
                />
                <div className="mt-sm gap-sm xl:mt-lg flex flex-col lg:col-span-2 lg:flex-row lg:items-center lg:justify-between xl:col-span-1 xl:items-start xl:justify-start">
                  <ToggleField
                    className="mt-2"
                    disabled={disabled}
                    label="Доступен"
                    name={`variants.${index}.isAvailable`}
                  />
                  <Button
                    aria-label={`Удалить вариант ${index + 1}`}
                    className="w-full min-[769px]:!w-11 min-[769px]:!px-0"
                    disabled={disabled || values.variants.length === 1}
                    onClick={() => remove(index)}
                    type="button"
                    variant="danger"
                  >
                    <span className="gap-xs inline-flex items-center justify-center">
                      <IconTrash aria-hidden="true" size={18} />
                      <span className="min-[769px]:sr-only">Удалить</span>
                    </span>
                  </Button>
                </div>
              </div>
            ))}

            {typeof errors.variants === "string" ? (
              <Typography
                className="!text-danger"
                role="alert"
                variant="caption"
              >
                {errors.variants}
              </Typography>
            ) : null}

            <Button
              className="justify-self-start"
              disabled={
                disabled || values.variants.length >= PRODUCT_VARIANTS_MAX_COUNT
              }
              leftSection={<IconPlus aria-hidden="true" size={18} />}
              onClick={() => push(createEmptyProductVariant())}
              type="button"
              variant="secondary"
            >
              Добавить вариант
            </Button>
          </div>
        )}
      </FieldArray>
    </div>
  );
}
