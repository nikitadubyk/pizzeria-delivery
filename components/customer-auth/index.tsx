"use client";

import { FormikProvider } from "formik";
import { Dialog } from "@/components/ui";
import { cn } from "@/lib/class-names";
import { CodeStep } from "./code-step";
import { PhoneStep } from "./phone-step";
import { dialogTitle } from "./helpers";
import type { CustomerAuthDialogProps } from "./types";
import { useCustomerAuth } from "./use-customer-auth";

export function CustomerAuthDialog(props: CustomerAuthDialogProps) {
  const { opened, onClose } = props;
  const { form, challenge, onChangePhone, onResend, ...step } =
    useCustomerAuth(props);
  return (
    <Dialog
      variant="plain"
      opened={opened}
      withinPortal={false}
      title={dialogTitle(challenge)}
      closeButtonProps={{ disabled: step.busy }}
      onClose={() => {
        if (!step.busy) onClose();
      }}
    >
      <FormikProvider value={form}>
        {challenge ? (
          <CodeStep
            {...step}
            challenge={challenge}
            opened={opened}
            onChangePhone={onChangePhone}
            onResend={onResend}
          />
        ) : (
          <PhoneStep {...step} />
        )}
      </FormikProvider>
      <div
        className="mt-6 flex justify-center gap-3 landscape:max-lg:hidden"
        aria-hidden="true"
      >
        {[false, true].map((second) => (
          <span
            key={String(second)}
            className={cn(
              "size-2 rounded-full",
              second === !!challenge ? "bg-text/80" : "bg-text/25"
            )}
          />
        ))}
      </div>
    </Dialog>
  );
}
