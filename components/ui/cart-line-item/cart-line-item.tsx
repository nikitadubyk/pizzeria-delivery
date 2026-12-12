"use client";

import { IconTrash } from "@tabler/icons-react";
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
      "border-border bg-background text-text grid min-w-0 gap-4 rounded-lg border p-4 shadow-sm shadow-inverse/10 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center",
      disabled && "bg-surface-muted",
      interactiveTransitionClassName,
      className
    )}
    {...props}
  >
    <div className="grid min-w-0 gap-2">
      <h3 className="text-h6 text-text m-0 truncate">{title}</h3>

      {options?.length ? (
        <dl className="text-muted text-body-sm m-0 flex min-w-0 flex-wrap gap-x-3 gap-y-1">
          {options.map((option, index) => (
            <div key={index} className="flex min-w-0 gap-1">
              <dt className="text-muted text-label shrink-0">{option.label}</dt>
              {option.value ? (
                <dd className="text-muted m-0 min-w-0 truncate">
                  {option.value}
                </dd>
              ) : null}
            </div>
          ))}
        </dl>
      ) : null}
    </div>

    <div className="grid min-w-0 grid-cols-[auto_1fr_auto] items-center gap-3 sm:grid-cols-[auto_auto_auto]">
      <QuantityStepper
        disabled={disabled}
        max={maxQuantity}
        min={minQuantity}
        onChange={onQuantityChange}
        size="sm"
        value={quantity}
      />

      <span className="text-text text-h5 justify-self-end whitespace-nowrap">
        {price}
      </span>

      {onRemove ? (
        <button
          aria-label={removeLabel}
          className={cn(
            "border-border text-muted focus-visible:outline-primary-active enabled:hover:border-danger-hover enabled:hover:bg-danger-soft enabled:hover:text-danger-active enabled:active:border-danger-active grid size-9 shrink-0 place-items-center rounded-full border focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 enabled:cursor-pointer disabled:cursor-not-allowed disabled:opacity-60",
            interactiveMotionTransitionClassName
          )}
          disabled={disabled}
          onClick={onRemove}
          type="button"
        >
          <IconTrash aria-hidden="true" size={18} stroke={2.25} />
        </button>
      ) : null}
    </div>
  </article>
);
