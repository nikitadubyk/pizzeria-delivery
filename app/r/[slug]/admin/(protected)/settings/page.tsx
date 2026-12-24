"use client";

import { ColorInput } from "@mantine/core";
import { IconDeviceFloppy, IconTruckDelivery } from "@tabler/icons-react";
import { Form, Formik, type FormikHelpers, type FormikProps } from "formik";
import { useRef } from "react";

import { RestaurantPermissionPage } from "@/components/admin/restaurant-permission-gate";
import { SettingsSectionHeading } from "@/components/admin/settings/settings-section-heading";
import { WorkingHoursFields } from "@/components/admin/settings/working-hours-fields";
import { Details } from "@/components/details";
import { Button, PriceInputField } from "@/components/ui";
import {
  showErrorNotification,
  showSuccessNotification,
} from "@/components/ui/notification";
import { RESTAURANT_PERMISSION as P } from "@/lib/auth/restaurant-permissions";
import { getApiErrorMessage } from "@/store/api/error";
import {
  restaurantSettingsMutationOptions,
  useGetRestaurantSettingsQuery,
  useUpdateRestaurantSettingsMutation,
} from "@/store/api/restaurant-settings.api";

import {
  getRestaurantSettingsFormInitialValues,
  getRestaurantSettingsPatch,
  restaurantSettingsFormValidationSchema,
} from "./config";
import type { RestaurantSettingsFormValues } from "./types";

export default function SettingsPage() {
  return (
    <RestaurantPermissionPage permission={P.SETTINGS_MANAGE}>
      <SettingsPageContent />
    </RestaurantPermissionPage>
  );
}

function SettingsPageContent() {
  const query = useGetRestaurantSettingsQuery();
  const { currentData: settings } = query;
  const formRef = useRef<FormikProps<RestaurantSettingsFormValues>>(null);
  const [updateSettings, { isLoading: isSaving }] =
    useUpdateRestaurantSettingsMutation(restaurantSettingsMutationOptions);

  const handleSubmit = async (
    values: RestaurantSettingsFormValues,
    helpers: FormikHelpers<RestaurantSettingsFormValues>
  ) => {
    try {
      if (!formRef.current || isSaving) return;
      const patch = getRestaurantSettingsPatch(
        values,
        formRef.current.initialValues
      );
      if (!patch) {
        helpers.resetForm();
        return;
      }
      const updatedSettings = await updateSettings(patch).unwrap();

      helpers.resetForm({
        values: getRestaurantSettingsFormInitialValues(updatedSettings),
      });
      showSuccessNotification({ message: "Настройки сохранены" });
    } catch (error) {
      showErrorNotification({
        message: getApiErrorMessage(error, "Не удалось сохранить настройки"),
      });
    }
  };

  return (
    <section className="gap-lg grid w-full content-start">
      <div>
        <span className="text-caption-strong text-muted uppercase">
          Управление рестораном
        </span>
        <h1 className="text-h1">Настройки</h1>
      </div>

      <Details
        className="min-h-72 w-full"
        errorMessage="Не удалось загрузить настройки"
        hasData={settings !== undefined}
        query={query}
      >
        {settings ? (
          <Formik
            innerRef={formRef}
            enableReinitialize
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
              const disabled = isSubmitting || isSaving;
              return (
                <Form
                  className="gap-lg border-border bg-background p-md sm:p-lg grid w-full rounded-xl border"
                  noValidate
                >
                  <SettingsSectionHeading
                    icon={IconTruckDelivery}
                    title="Доставка"
                  >
                    Укажите фиксированную стоимость доставки. Значение 0 ₽
                    означает бесплатную доставку.
                  </SettingsSectionHeading>

                  <PriceInputField
                    autoComplete="off"
                    disabled={disabled}
                    label="Цена доставки, ₽"
                    name="deliveryPrice"
                    placeholder="Например, 300"
                  />

                  <ColorInput
                    description="Цвет витрины. Чтобы вернуть цвет по умолчанию, нажмите «Сбросить», затем «Сохранить»."
                    disabled={disabled}
                    error={touched.primaryColor && errors.primaryColor}
                    fixOnBlur={false}
                    format="hex"
                    inputContainer={(input) => (
                      <div className="gap-sm flex flex-col items-start sm:flex-row sm:items-center">
                        <div className="w-full min-w-0 flex-1">{input}</div>
                        <Button
                          className="shrink-0"
                          disabled={disabled || values.primaryColor === ""}
                          onClick={() => void setFieldValue("primaryColor", "")}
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

                  <WorkingHoursFields disabled={disabled} />

                  <div className="border-border pt-md flex justify-end border-t">
                    <Button
                      disabled={!dirty || disabled}
                      leftSection={
                        <IconDeviceFloppy aria-hidden="true" size={18} />
                      }
                      loading={disabled}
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
  );
}
