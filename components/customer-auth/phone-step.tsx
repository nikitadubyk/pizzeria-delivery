import { Form, useFormikContext } from "formik";
import { useId } from "react";
import { Button, PhoneInputField } from "@/components/ui";
import { cn } from "@/lib/class-names";
import { actionClassName, phoneInputClassName } from "./config";
import type { AuthValues, StepProps } from "./types";

export function PhoneStep({ busy, error, onEdit }: StepProps) {
  const id = useId();
  const {
    values: { phone },
    isValid,
  } = useFormikContext<AuthValues>();
  return (
    <Form className="flex min-w-0 flex-col" noValidate>
      <p className="text-body text-text/70">Чтобы войти в профиль</p>
      <div className="relative mt-6 sm:mt-7 landscape:max-lg:mt-3">
        <label htmlFor={id} className="sr-only">
          Номер телефона
        </label>
        {!phone && (
          <span
            aria-hidden="true"
            className="text-h4 sm:text-h3 text-text pointer-events-none absolute top-0 left-4 z-1 flex h-15 items-center sm:h-16"
          >
            +7
          </span>
        )}
        <PhoneInputField
          name="phone"
          id={id}
          autoFocus
          autoComplete="tel"
          placeholder="Номер телефона"
          disabled={busy}
          inputClassName={cn(phoneInputClassName, !phone && "pl-12 sm:pl-13")}
          onChange={onEdit}
        />
      </div>
      <p className="text-body-sm text-text/65 mt-5 mb-4 landscape:max-lg:my-2">
        Подтвердите номер звонком или СМС. Если вы впервые у нас, создадим
        профиль после подтверждения.
      </p>
      {error && (
        <p className="text-danger-active text-body-sm mb-3" role="alert">
          {error.message}
        </p>
      )}
      <Button
        fullWidth
        radius="xl"
        className={actionClassName}
        type="submit"
        loading={busy}
        disabled={!phone || !isValid || busy}
      >
        Продолжить
      </Button>
    </Form>
  );
}
