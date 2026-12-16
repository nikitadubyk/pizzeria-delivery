"use client";

import { Input as MantineInput } from "@mantine/core";
import FormattedInput from "input-format/react";
import type { Value } from "react-phone-number-input/input";
import { cn } from "@/lib/class-names";

import { AppPhoneInputProps } from "./types";
import {
  parseRussianPhone,
  wrapperClassNames,
  formatRussianPhone,
  phoneInputRootClassName,
  getRussianNationalNumber,
} from "./config";

export const PhoneInput = ({
  id,
  name,
  autoFocus,
  autoComplete,
  error,
  label,
  value,
  onBlur,
  onFocus,
  disabled,
  onChange,
  required,
  className,
  description,
  withAsterisk,
  inputClassName,
  placeholder = "+7 (999) 123-45-67",
}: AppPhoneInputProps) => (
  <MantineInput.Wrapper
    classNames={wrapperClassNames}
    description={description}
    error={error}
    id={id}
    label={label}
    required={required}
    withAsterisk={withAsterisk}
  >
    <FormattedInput
      id={id}
      type="tel"
      data-autofocus={autoFocus || undefined}
      autoFocus={autoFocus}
      autoComplete={autoComplete}
      name={name}
      inputMode="tel"
      onBlur={onBlur}
      onFocus={onFocus}
      disabled={disabled}
      parse={parseRussianPhone}
      placeholder={placeholder}
      format={formatRussianPhone}
      value={getRussianNationalNumber(value)}
      aria-invalid={Boolean(error) || undefined}
      onChange={(nationalNumber) =>
        onChange?.(
          nationalNumber ? (`+7${nationalNumber}` as Value) : undefined
        )
      }
      className={cn(
        phoneInputRootClassName,
        Boolean(error)
          ? "border-danger! focus-within:border-danger! focus:ring-danger-soft!"
          : undefined,
        inputClassName,
        className
      )}
    />
  </MantineInput.Wrapper>
);
