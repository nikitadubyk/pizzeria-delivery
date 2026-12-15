"use client";

import { Image, UnstyledButton } from "@mantine/core";
import { IconCircleCheck } from "@tabler/icons-react";
import { useId } from "react";

import type { AddonDto } from "@/api-contracts";
import { cn, interactiveTransitionClassName } from "@/lib/class-names";
import { PRODUCT_IMAGE_PLACEHOLDER } from "@/lib/images/config";
import { formatKopecks } from "@/lib/money";

export type ProductAddonOption = Pick<
  AddonDto,
  "id" | "name" | "price" | "imageUrl"
>;

type ProductAddonPickerProps = {
  addons: readonly ProductAddonOption[];
  disabled?: boolean;
  selectedIds: readonly string[];
  onChange: (selectedIds: string[]) => void;
};

export function ProductAddonPicker({
  addons,
  disabled,
  onChange,
  selectedIds,
}: ProductAddonPickerProps) {
  const headingId = useId();
  if (addons.length === 0) return null;

  return (
    <div
      aria-labelledby={headingId}
      className="@container grid min-w-0 gap-3"
      role="group"
    >
      <h3 className="text-h5" id={headingId}>
        Добавить по вкусу
      </h3>
      <div className="grid grid-cols-2 gap-3 @min-[18.25rem]:grid-cols-3">
        {addons.map((addon) => {
          const selected = selectedIds.includes(addon.id);
          return (
            <UnstyledButton
              aria-pressed={selected}
              disabled={disabled}
              className={cn(
                "bg-background text-text focus-visible:outline-primary-active enabled:hover:border-primary grid w-full min-w-0 cursor-pointer grid-rows-[auto_1fr_auto] items-center justify-items-center gap-1.5 rounded-xl border px-2 py-2 text-center shadow-sm focus-visible:outline-2 focus-visible:-outline-offset-2 disabled:cursor-wait",
                selected ? "border-primary-active" : "border-border",
                interactiveTransitionClassName
              )}
              key={addon.id}
              onClick={() =>
                onChange(
                  selected
                    ? selectedIds.filter((id) => id !== addon.id)
                    : [...selectedIds, addon.id]
                )
              }
              type="button"
            >
              <Image
                alt=""
                className="aspect-square w-full max-w-14"
                fallbackSrc={PRODUCT_IMAGE_PLACEHOLDER}
                fit="contain"
                loading="lazy"
                src={addon.imageUrl || PRODUCT_IMAGE_PLACEHOLDER}
              />
              <span className="text-caption max-w-full min-w-0 wrap-break-word">
                {addon.name}
              </span>
              <span className="inline-flex max-w-full items-center justify-center gap-1 tabular-nums">
                {selected && (
                  <IconCircleCheck
                    aria-hidden="true"
                    className="text-primary-active block size-3.5 shrink-0"
                  />
                )}
                <span className="text-label min-w-0 wrap-break-word">
                  {formatKopecks(addon.price)}
                </span>
              </span>
            </UnstyledButton>
          );
        })}
      </div>
    </div>
  );
}
