"use client";

import { Radio, SegmentedControl } from "@mantine/core";
import { useField, useFormikContext } from "formik";
import { useId } from "react";
import { PriceInputField } from "../fields";
import { controlError } from "../fields/control-error";
import { changeOptions, methods } from "./config";
import type { PaymentPickerProps, PaymentSelection } from "./types";

export type { PaymentPickerProps, PaymentSelection } from "./types";

const PaymentMethodField = ({ name }: PaymentPickerProps) => {
  const [field, meta, helpers] = useField<PaymentSelection["method"]>(
    `${name}.method`
  );
  const { setFieldValue, setFieldTouched } = useFormikContext();

  return (
    <Radio.Group
      label="Оплата"
      classNames={{ label: "text-h4 mb-4" }}
      name={field.name}
      value={field.value}
      error={controlError(meta)}
      onChange={(method) => {
        if (method === field.value) return;
        const payment: PaymentSelection =
          method === "cash" ? { method, changeFrom: "" } : { method };
        void helpers.setTouched(true, false);
        void setFieldTouched(`${name}.changeFrom`, false, false);
        void setFieldValue(name, payment);
      }}
    >
      <div className="grid grid-cols-2 gap-2">
        {methods.map(({ value: method, label, icon: Icon }) => (
          <Radio.Card
            key={method}
            value={method}
            tabIndex={method === field.value ? 0 : -1}
            className="min-w-0 p-3"
          >
            <span className="flex h-full min-h-16 w-full flex-col justify-between gap-2">
              <span className="flex items-center justify-between">
                <Icon aria-hidden size={24} />
                <Radio.Indicator />
              </span>
              <span className="text-label">{label}</span>
            </span>
          </Radio.Card>
        ))}
      </div>
    </Radio.Group>
  );
};

const CashChangeField = ({ name }: PaymentPickerProps) => {
  const changeLabelId = useId();
  const { getFieldMeta, setFieldValue, setFieldTouched } = useFormikContext();
  const { value } = getFieldMeta<string | null>(name);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-body" id={changeLabelId}>
          Потребуется сдача?
        </span>
        <SegmentedControl
          aria-labelledby={changeLabelId}
          radius="xl"
          withItemsBorders={false}
          classNames={{
            root: "bg-surface-muted min-w-44",
            label: "text-label text-muted data-active:text-text",
            indicator: "bg-background",
          }}
          data={changeOptions}
          value={value !== null}
          onChange={(needsChange) => {
            void setFieldTouched(name, false, false);
            void setFieldValue(name, needsChange ? "" : null);
          }}
        />
      </div>
      {value !== null && (
        <PriceInputField
          name={name}
          label="С какой суммы нужна сдача?"
          placeholder="Сумма"
          rightSection="₽"
        />
      )}
    </>
  );
};

export const PaymentPicker = ({ name }: PaymentPickerProps) => {
  const [{ value }] = useField<PaymentSelection>(name);
  return (
    <div className="text-text grid min-w-0 gap-5">
      <PaymentMethodField name={name} />
      {value.method === "cash" && (
        <CashChangeField name={`${name}.changeFrom`} />
      )}
    </div>
  );
};
