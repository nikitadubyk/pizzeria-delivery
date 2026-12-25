"use client";

import { IconDeviceFloppy } from "@tabler/icons-react";
import { Form, Formik, type FormikHelpers, type FormikProps } from "formik";
import { useRef } from "react";

import { RestaurantPermissionPage } from "@/components/admin/restaurant-permission-gate";
import { RestaurantInfoFields } from "@/components/admin/settings/restaurant-info-fields";
import { DeliverySettingsFields } from "@/components/admin/settings/delivery-settings-fields";
import { PickupSettingsFields } from "@/components/admin/settings/pickup-settings-fields";
import { PaymentSettingsFields } from "@/components/admin/settings/payment-settings-fields";
import { WorkingHoursFields } from "@/components/admin/settings/working-hours-fields";
import { AppearanceSettingsFields } from "@/components/admin/settings/appearance-settings-fields";
import type { RestaurantSettingsFormValues } from "@/components/admin/settings/types";
import { Details } from "@/components/details";
import { Button, Tabs } from "@/components/ui";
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
  getInvalidSettingsTab,
  getRestaurantSettingsFormInitialValues,
  getRestaurantSettingsPatch,
  hasRestaurantSettingsChanges,
  restaurantSettingsFormValidationSchema,
  settingsTabLabels,
} from "./config";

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
      if (!patch) return;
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
    <section className="gap-lg flex w-full shrink-0 grow flex-col">
      <div>
        <span className="text-caption-strong text-muted uppercase">
          Управление рестораном
        </span>
        <h1 className="text-h1">Настройки</h1>
      </div>

      <Details
        className="flex min-h-72 w-full grow flex-col"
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
              initialValues,
              isSubmitting,
              submitCount,
              values,
            }) => {
              const disabled = isSubmitting || isSaving;
              const canSave =
                !disabled &&
                dirty &&
                hasRestaurantSettingsChanges(values, initialValues);
              const invalidTab =
                submitCount > 0 && !disabled
                  ? getInvalidSettingsTab(errors)
                  : null;
              return (
                <Form
                  className="border-border bg-background flex w-full grow flex-col rounded-xl border"
                  noValidate
                >
                  <Tabs
                    className="p-md sm:p-lg min-w-0 grow [&_:focus]:scroll-mb-32"
                    variant="pills"
                    attributes={{ list: { "aria-label": "Разделы настроек" } }}
                    classNames={{
                      list: "flex-wrap",
                      tab: "max-sm:w-full",
                      panel: "border-border mt-md min-w-0 border-t",
                    }}
                    items={[
                      {
                        value: "general",
                        label: settingsTabLabels.general,
                        content: (
                          <div className="gap-lg grid min-w-0">
                            <RestaurantInfoFields disabled={disabled} />
                            <DeliverySettingsFields disabled={disabled} />
                            <PickupSettingsFields disabled={disabled} />
                            <PaymentSettingsFields disabled={disabled} />
                            <WorkingHoursFields disabled={disabled} />
                          </div>
                        ),
                      },
                      {
                        value: "appearance",
                        label: settingsTabLabels.appearance,
                        content: (
                          <AppearanceSettingsFields disabled={disabled} />
                        ),
                      },
                    ]}
                  />

                  <footer className="border-border bg-background gap-sm px-md pt-sm sm:px-lg sm:pt-md -bottom-md md:-bottom-xl sticky z-10 flex shrink-0 flex-wrap items-center justify-end rounded-b-xl border-t pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:pb-4">
                    {invalidTab && (
                      <p
                        role="alert"
                        className="text-body-sm text-danger-active"
                      >
                        Проверьте поля на вкладке «
                        {settingsTabLabels[invalidTab]}».
                      </p>
                    )}
                    <Button
                      className="max-sm:w-full"
                      disabled={!canSave}
                      leftSection={
                        <IconDeviceFloppy aria-hidden="true" size={18} />
                      }
                      loading={disabled}
                      type="submit"
                    >
                      Сохранить
                    </Button>
                  </footer>
                </Form>
              );
            }}
          </Formik>
        ) : null}
      </Details>
    </section>
  );
}
