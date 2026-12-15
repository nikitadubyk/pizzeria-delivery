"use client";

import { Image } from "@mantine/core";
import { IconX } from "@tabler/icons-react";
import { PRODUCT_IMAGE_PLACEHOLDER } from "@/lib/images/config";
import {
  cn,
  interactiveMotionTransitionClassName,
  interactiveTransitionClassName,
} from "@/lib/class-names";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { QuantityStepper } from "../quantity-stepper";

export type CartLineItemOption = {
  label: ReactNode;
  value?: ReactNode;
};

export type CartLineItemProps = Omit<
  ComponentPropsWithoutRef<"article">,
  "children" | "title"
> & {
  disabled?: boolean;
  imageSrc?: string | null;
  onEdit?: () => void;
  maxQuantity?: number;
  minQuantity?: number;
  onQuantityChange: (quantity: number) => void;
  onRemove?: () => void;
  options?: CartLineItemOption[];
  price: ReactNode;
  quantity: number;
  removeLabel?: string;
  title: ReactNode;
};

export const CartLineItem = ({
  className,
  disabled = false,
  imageSrc,
  onEdit,
  maxQuantity = 99,
  minQuantity = 1,
  onQuantityChange,
  onRemove,
  options,
  price,
  quantity,
  removeLabel = "Удалить из корзины",
  title,
  ...props
}: CartLineItemProps) => (
  <article
    className={cn(
      "border-border bg-background text-text grid min-w-0 gap-3 border-b px-4 py-5 sm:px-6",
      disabled && "bg-surface-muted",
      interactiveTransitionClassName,
      className
    )}
    {...props}
  >
    <div className="flex items-center gap-3">
      <Image
        className="size-16 shrink-0 sm:size-18"
        alt=""
        src={imageSrc || PRODUCT_IMAGE_PLACEHOLDER}
        fallbackSrc={PRODUCT_IMAGE_PLACEHOLDER}
        fit="contain"
      />
      <div className="grid min-w-0 flex-1 gap-1 wrap-anywhere">
        <h3 className="text-h6 text-text m-0">{title}</h3>

        {options?.length ? (
          <ul className="text-muted text-body-sm m-0 flex min-w-0 flex-wrap gap-x-2 gap-y-1">
            {options.map((option, index) => (
              <li key={index} className="min-w-0">
                {option.label} {option.value}
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      {onRemove ? (
        <button
          aria-label={removeLabel}
          className={cn(
            "text-muted focus-visible:outline-primary-active enabled:hover:bg-danger-soft enabled:hover:text-danger-active -mt-2 -mr-2 grid size-9 shrink-0 place-items-center self-start rounded-full focus-visible:outline-2 enabled:cursor-pointer disabled:cursor-not-allowed disabled:opacity-60",
            interactiveMotionTransitionClassName
          )}
          disabled={disabled}
          onClick={onRemove}
          type="button"
        >
          <IconX aria-hidden="true" size={18} />
        </button>
      ) : null}
    </div>
    <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
      <span className="text-text text-h6 mr-auto tabular-nums">{price}</span>
      {onEdit && (
        <button
          className="text-label text-primary-ink focus-visible:outline-primary-active min-h-9 focus-visible:outline-2 enabled:cursor-pointer enabled:hover:underline"
          disabled={disabled}
          onClick={onEdit}
          type="button"
        >
          Изменить
        </button>
      )}
      <QuantityStepper
        className="bg-surface-muted border-0 shadow-none [&_button]:border-0 [&_button:disabled]:opacity-40"
        disabled={disabled}
        max={maxQuantity}
        min={minQuantity}
        onChange={onQuantityChange}
        size="sm"
        value={quantity}
      />
    </div>
  </article>
);
