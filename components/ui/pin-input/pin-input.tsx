"use client";

import { PinInput as MantinePinInput, type PinInputProps } from "@mantine/core";
import { useId } from "react";

export type AppPinInputProps = Omit<PinInputProps, "error"> & {
  error?: string;
};

export function PinInput({
  length = 4,
  ariaLabel = "Цифра кода",
  error,
  autoFocus,
  getInputProps,
  ...props
}: AppPinInputProps) {
  const errorId = useId();
  return (
    <>
      <MantinePinInput
        type="number"
        placeholder=""
        length={length}
        autoFocus={autoFocus}
        error={!!error}
        getInputProps={(index) => ({
          "aria-label": `${ariaLabel} ${index + 1} из ${length}`,
          "aria-describedby": error ? errorId : undefined,
          "data-autofocus": (autoFocus && index === 0) || undefined,
          ...getInputProps?.(index),
        })}
        classNames={{
          root: "mx-auto w-full justify-center flex-nowrap! gap-2! min-w-0",
          pinInput: "min-w-0! flex-1 max-w-15 h-auto!",
          input:
            "text-h3! text-text! bg-text/5! border-transparent! rounded-xl! px-0! h-13! sm:h-15! landscape:max-lg:h-11! focus:border-primary! focus:ring-2! focus:ring-primary-soft! aria-invalid:border-danger-active!",
        }}
        {...props}
      />
      {error && (
        <p
          className="text-danger-active text-caption mt-1"
          role="alert"
          id={errorId}
        >
          {error}
        </p>
      )}
    </>
  );
}
