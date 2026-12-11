"use client";

import { ColorInput } from "@mantine/core";
import { IconDeviceFloppy, IconTruckDelivery } from "@tabler/icons-react";
import { Form, Formik, type FormikHelpers } from "formik";

import { RestaurantPermissionPage } from "@/components/admin/restaurant-permission-gate";
import { Details } from "@/components/details";
import { Button, PriceInputField, Typography } from "@/components/ui";
import {
  showErrorNotification,
  showSuccessNotification,
} from "@/components/ui/notification";
import { RESTAURANT_PERMISSION as P } from "@/lib/auth/restaurant-permissions";
import { getApiErrorMessage } from "@/store/api/error";
import {
  useGetRestaurantSettingsQuery,
  useUpdateRestaurantSettingsMutation,
} from "@/store/api/restaurant-settings.api";

import {
  getRestaurantSettingsFormInitialValues,
  getRestaurantSettingsRequest,
  restaurantSettingsFormValidationSchema,
} from "./config";
import type { RestaurantSettingsFormValues } from "./types";

export default function SettingsPage() {
  const query = useGetRestaurantSettingsQuery();
  const { currentData: settings } = query;
  const [updateSettings, { isLoading: isSaving }] =
    useUpdateRestaurantSettingsMutation();

  const handleSubmit = async (
    values: RestaurantSettingsFormValues,
    helpers: FormikHelpers<RestaurantSettingsFormValues>
  ) => {
    try {
      const updatedSettings = await updateSettings(
        getRestaurantSettingsRequest(values)
      ).unwrap();

      helpers.resetForm({
        values: getRestaurantSettingsFormInitialValues(updatedSettings),
      });
      showSuccessNotification({ message: "Настройки сохранены" });
    } catch (error) {
      showErrorNotification({
        message: getApiErrorMessage(error, "Не удалось сохранить настройки"),
      });
    } finally {
      helpers.setSubmitting(false);
    }
  };

  return (
    <RestaurantPermissionPage permission={P.SETTINGS_MANAGE}>
      <section className="gap-lg grid w-full content-start">
        <div>
          <Typography muted variant="eyebrow">
            Управление рестораном
          </Typography>
          <Typography className="!text-2xl sm:!text-4xl" variant="h1">
            Настройки
          </Typography>
        </div>

        <Details
          className="min-h-72 w-full"
          errorMessage="Не удалось загрузить настройки"
          hasData={settings !== undefined}
          query={query}
        >
          {settings ? (
            <Formik
              initialValues={getRestaurantSettingsFormInitialValues(settings)}
              onSubmit={handleSubmit}
              validationSchema={restaurantSettingsFormValidationSchema}
            >
              {({
                dirty,
                errors,
                isSubmitting,
                setFieldTouched,
                setFieldValue,
                touched,
                values,
              }) => {
                const pending = isSubmitting || isSaving;

                return (
                  <Form
                    className="gap-lg border-border bg-background p-md sm:p-lg grid w-full rounded-xl border"
                    noValidate
                  >
                    <div className="gap-md flex items-start">
                      <div className="bg-primary-soft text-primary-active grid size-11 shrink-0 place-items-center rounded-xl">
                        <IconTruckDelivery aria-hidden="true" size={24} />
                      </div>
                      <div className="gap-xs grid">
                        <Typography variant="h3">Доставка</Typography>
                        <Typography muted variant="bodySm">
                          Укажите фиксированную стоимость доставки. Значение 0 ₽
                          означает бесплатную доставку.
                        </Typography>
                      </div>
                    </div>

                    <PriceInputField
                      autoComplete="off"
                      disabled={pending}
                      label="Цена доставки, ₽"
                      name="deliveryPrice"
                      placeholder="Например, 300"
                    />

                    <ColorInput
                      description="Цвет витрины. Чтобы вернуть цвет по умолчанию, нажмите «Сбросить», затем «Сохранить»."
                      disabled={pending}
                      error={touched.primaryColor && errors.primaryColor}
                      fixOnBlur={false}
                      format="hex"
                      inputContainer={(input) => (
                        <div className="gap-sm flex flex-col items-start sm:flex-row sm:items-center">
                          <div className="w-full min-w-0 flex-1">{input}</div>
                          <Button
                            className="shrink-0"
                            disabled={pending || values.primaryColor === ""}
                            onClick={() =>
                              void setFieldValue("primaryColor", "")
                            }
                            type="button"
                            variant="secondary"
                          >
                            Сбросить
                          </Button>
                        </div>
                      )}
                      label="Основной цвет"
                      name="primaryColor"
                      onBlur={() => void setFieldTouched("primaryColor")}
                      onChange={(color) =>
                        void setFieldValue("primaryColor", color)
                      }
                      placeholder="#RRGGBB"
                      value={values.primaryColor}
                    />

                    <div className="border-border pt-md flex justify-end border-t">
                      <Button
                        disabled={!dirty || pending}
                        leftSection={
                          <IconDeviceFloppy aria-hidden="true" size={18} />
                        }
                        loading={pending}
                        type="submit"
                      >
                        Сохранить
                      </Button>
                    </div>
                  </Form>
                );
              }}
            </Formik>
          ) : null}
        </Details>
      </section>
    </RestaurantPermissionPage>
  );
}
