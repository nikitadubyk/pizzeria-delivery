import { IconPencil } from "@tabler/icons-react";
import { useFormikContext } from "formik";
import { useEffect, useRef } from "react";
import { Button, PinInputField } from "@/components/ui";
import {
  formatRussianPhone,
  getRussianNationalNumber,
} from "@/components/ui/phone-input/config";
import { useElapsedSeconds } from "@/hooks";
import { cn } from "@/lib/class-names";
import { actionClassName } from "./config";
import { codeStepMessage, resendLabel } from "./helpers";
import type { AuthValues, CodeStepProps } from "./types";

export function CodeStep({
  challenge,
  opened,
  busy,
  error,
  onEdit,
  onChangePhone,
  onResend,
}: CodeStepProps) {
  const {
    values: { phone, code },
    submitForm,
    isSubmitting,
  } = useFormikContext<AuthValues>();
  const elapsed = useElapsedSeconds(challenge.receivedAt, opened);
  const firstDigit = useRef<HTMLInputElement>(null);
  const wait = Math.max(0, challenge.retryAfterSeconds - elapsed);
  const expired = elapsed >= challenge.expiresInSeconds;
  const call = challenge.method === "FLASHCALL";
  const canVerify = challenge.canVerify && !expired;
  const message = codeStepMessage(error, expired, challenge.warning);

  useEffect(() => {
    if (opened && canVerify && code.length === challenge.digits)
      void submitForm();
  }, [opened, canVerify, code, challenge.digits, submitForm]);

  useEffect(() => {
    if (opened && error && !busy && !code) firstDigit.current?.focus();
  }, [opened, error, busy, code]);

  return (
    <div className="flex min-w-0 flex-col">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="text-body text-text/70">
          {formatRussianPhone(getRussianNationalNumber(phone)).text}
        </span>
        <button
          type="button"
          className="text-primary-ink text-label focus-visible:outline-primary-active inline-flex cursor-pointer items-center gap-1 rounded-md py-1 hover:underline disabled:cursor-not-allowed"
          disabled={busy}
          onClick={onChangePhone}
          aria-label="Изменить номер"
        >
          Изменить <IconPencil size={15} aria-hidden="true" />
        </button>
      </div>
      {canVerify && (
        <>
          <p className="text-body text-text my-5 landscape:max-lg:my-2">
            {call
              ? `Введите последние ${challenge.digits} цифры номера, с которого вам звонят. Отвечать не нужно.`
              : `Введите код из СМС (${challenge.digits} цифр).`}
          </p>
          <PinInputField
            key={challenge.attemptId}
            ref={firstDigit}
            name="code"
            autoFocus
            oneTimeCode={!call}
            length={challenge.digits}
            disabled={busy}
            onChange={onEdit}
          />
          {challenge.mockCode && (
            <p className="text-primary-ink bg-primary-soft text-label mt-3 self-center rounded-full px-3 py-1 landscape:max-lg:mt-1">
              Тестовый код · {challenge.mockCode}
            </p>
          )}
        </>
      )}
      {isSubmitting ? (
        <p className="text-text/70 text-body-sm mt-3 text-center" role="status">
          Проверяем код…
        </p>
      ) : (
        message && (
          <p className="text-danger-active text-body-sm mt-3" role="alert">
            {message}
          </p>
        )
      )}
      <Button
        fullWidth
        radius="xl"
        className={cn(actionClassName, "mt-6 landscape:max-lg:mt-3")}
        disabled={busy || wait > 0}
        loading={busy && !isSubmitting}
        onClick={onResend}
      >
        {resendLabel(challenge.nextMethod, wait)}
      </Button>
    </div>
  );
}
