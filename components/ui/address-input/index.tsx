"use client";

import { Combobox, Loader, useCombobox } from "@mantine/core";
import { IconMapPin } from "@tabler/icons-react";

import { comboboxDefaults } from "@/components/theme/combobox";
import { Input } from "../input";
import type { AppAddressInputProps } from "./types";
import { useAddressSearch } from "./use-address-search";

export type { AddressCoordinates, AppAddressInputProps } from "./types";

export const AddressInput = ({
  city,
  value,
  onChange,
  onBlur,
  disabled,
  readOnly,
  ...props
}: AppAddressInputProps) => {
  const { enabled, suggestions, search, clear, loading, notice } =
    useAddressSearch(value, city);
  const suggest = enabled && !disabled && !readOnly;
  const combobox = useCombobox({
    opened: suggest && suggestions.length > 0,
    onDropdownClose: clear,
  });

  return (
    <Combobox
      {...comboboxDefaults}
      withinPortal={false}
      store={combobox}
      onOptionSubmit={(index) => {
        const item = suggestions[Number(index)];
        combobox.resetSelectedOption();
        clear();
        if (item) onChange(item.value, item.coordinates);
      }}
      classNames={{
        dropdown: "border-border bg-background shadow-md shadow-text/10",
        option:
          "text-body-sm text-text rounded-lg px-3 py-2 hover:bg-primary-soft hover:text-primary-ink data-[combobox-selected]:bg-primary-soft data-[combobox-selected]:text-primary-ink",
      }}
    >
      <Combobox.Target
        withExpandedAttribute
        withKeyboardNavigation={suggest}
        withAriaAttributes={suggest}
      >
        <Input
          label="Адрес доставки"
          leftSection={<IconMapPin size={18} aria-hidden />}
          placeholder="Улица и номер дома"
          autoComplete="off"
          {...props}
          value={value}
          disabled={disabled}
          readOnly={readOnly}
          onChange={(event) => {
            const text = event.currentTarget.value;
            combobox.resetSelectedOption();
            onChange(text, null);
            if (suggest) search(text);
          }}
          onBlur={(event) => {
            clear();
            onBlur?.(event);
          }}
          rightSection={
            loading && (
              <Loader size="xs" color="brand" aria-label="Поиск адреса" />
            )
          }
          description={
            notice ? <span role="status">{notice}</span> : props.description
          }
        />
      </Combobox.Target>
      <Combobox.Dropdown>
        <Combobox.Options
          aria-label="Подсказки адресов"
          className="max-h-52 overflow-y-auto overscroll-contain"
        >
          {suggestions.map((item, index) => (
            <Combobox.Option key={index} value={String(index)}>
              {item.value}
            </Combobox.Option>
          ))}
        </Combobox.Options>
      </Combobox.Dropdown>
    </Combobox>
  );
};
