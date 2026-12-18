import dayjs from "dayjs";
import { useFormik } from "formik";
import { useEffect, useRef, useState } from "react";
import type { CaptchaRequest } from "@/api-contracts/customer-auth";
import { customerAuthApi } from "@/store/api/customer-auth.api";
import type { ApiErrorDetails } from "@/store/api/error";
import { codeSchema, phoneSchema } from "./config";
import { authError, hasStatus, isTerminalVerificationError } from "./helpers";
import { useCustomerAuthSlug } from "./use-customer-session";
import type {
  ActiveChallenge,
  AuthValues,
  CustomerAuthDialogProps,
} from "./types";

export function useCustomerAuth({
  opened,
  onSuccess,
}: CustomerAuthDialogProps) {
  const slug = useCustomerAuthSlug();
  const [send, { isLoading: sending }] = customerAuthApi.useSendCodeMutation();
  const [verify] = customerAuthApi.useVerifyCodeMutation();
  const [challenge, setChallenge] = useState<ActiveChallenge | null>(null);
  const [error, setError] = useState<ApiErrorDetails | null>(null);
  const pending = useRef<CaptchaRequest | null>(null);
  const inFlight = useRef(false);

  function changePhone() {
    pending.current = null;
    resetCode();
    setChallenge(null);
    setError(null);
  }

  async function requestCode(phone: string) {
    if (inFlight.current) return;
    inFlight.current = true;
    setError(null);
    try {
      // A fresh proof after a network error must keep the same dispatch ID.
      if (pending.current?.phone !== phone) {
        pending.current = {
          phone,
          requestId: crypto.randomUUID(),
          previousAttemptId: challenge?.nextMethod
            ? challenge.attemptId
            : undefined,
        };
      }
      const result = await send({ slug, input: pending.current }).unwrap();
      pending.current = null;
      resetCode();
      setChallenge({ ...result, receivedAt: dayjs() });
    } catch (reason) {
      if (hasStatus(reason, 409)) changePhone();
      setError(authError(reason));
    } finally {
      inFlight.current = false;
    }
  }

  const form = useFormik<AuthValues>({
    initialValues: { phone: "", code: "" },
    validateOnBlur: !challenge,
    validationSchema: challenge ? codeSchema(challenge.digits) : phoneSchema,
    onSubmit: async ({ phone, code }) => {
      if (!challenge) return requestCode(phone);
      if (inFlight.current || !challenge.canVerify) return;
      inFlight.current = true;
      setError(null);
      try {
        await verify({
          slug,
          input: { attemptId: challenge.attemptId, code },
        }).unwrap();
        onSuccess();
      } catch (reason) {
        resetCode();
        const failure = authError(reason);
        if (isTerminalVerificationError(failure)) {
          setChallenge({ ...challenge, canVerify: false, mockCode: undefined });
        }
        setError(failure);
      } finally {
        inFlight.current = false;
      }
    },
  });

  const { setFieldTouched, touched, values } = form;
  useEffect(() => {
    if (!opened && touched.phone && !values.phone) {
      void setFieldTouched("phone", false, false);
    }
  }, [opened, touched.phone, values.phone, setFieldTouched]);

  function resetCode() {
    form.resetForm({ values: { phone: form.values.phone, code: "" } });
  }

  return {
    form,
    challenge,
    error,
    busy: sending || form.isSubmitting,
    onEdit: () => setError(null),
    onChangePhone: changePhone,
    onResend: () => {
      void requestCode(form.values.phone);
    },
  };
}
