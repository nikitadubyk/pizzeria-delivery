"use client";

import { IconTicket } from "@tabler/icons-react";
import { useId } from "react";
import { Button, InputField } from "@/components/ui";
import { formatCartCount } from "@/lib/cart/format-count";
import { joinStrings } from "@/lib/join-strings";
import { formatKopecks } from "@/lib/money";
import type { OrderSummaryProps } from "./types";

export type { OrderSummaryProps } from "./types";

export const OrderSummary = ({
  cart,
  fulfillment,
  disabled,
}: OrderSummaryProps) => {
  const titleId = useId();
  const delivery = fulfillment === "delivery";
  const subtotal = formatKopecks(cart.subtotal);

  return (
    <aside aria-labelledby={titleId} className="text-text grid min-w-0 gap-2">
      <section className="bg-background grid min-w-0 gap-3 rounded-2xl px-5 py-4">
        <h2 id={titleId} className="text-h5 border-border border-b pb-3">
          Состав заказа
        </h2>
        {cart.unavailable.length > 0 && (
          <p role="status" className="text-body-sm text-warning-active">
            Некоторые позиции недоступны и не входят в итог.
          </p>
        )}
        {cart.count > 0 ? (
          <>
            <p className="text-label-lg">
              {formatCartCount(cart.count)} на {subtotal}
            </p>
            <ul className="grid gap-3">
              {cart.lines.map(
                ({ id, name, item, variantLabel, addonNames, lineTotal }) => (
                  <li
                    key={id}
                    className="text-body-sm flex justify-between gap-3"
                  >
                    <div className="min-w-0 wrap-anywhere">
                      <p>{name}</p>
                      {variantLabel && (
                        <p className="text-caption text-muted">
                          {variantLabel}
                        </p>
                      )}
                      {addonNames.length > 0 && (
                        <p className="text-caption text-muted">
                          + {joinStrings(addonNames, ", ")}
                        </p>
                      )}
                    </div>
                    <div className="shrink-0 text-right whitespace-nowrap tabular-nums">
                      <p>{formatKopecks(lineTotal)}</p>
                      <p className="text-caption text-muted">
                        {item.quantity} шт.
                      </p>
                    </div>
                  </li>
                )
              )}
            </ul>
            <dl className="text-body-sm border-border grid gap-2 border-t pt-2 tabular-nums">
              {cart.discount > 0 && (
                <>
                  <div className="flex justify-between gap-2">
                    <dt>До скидки</dt>
                    <dd>{formatKopecks(cart.originalSubtotal)}</dd>
                  </div>
                  <div className="text-primary-ink flex justify-between gap-2">
                    <dt>Скидка</dt>
                    <dd>−{formatKopecks(cart.discount)}</dd>
                  </div>
                </>
              )}
              {delivery && (
                <div className="border-border flex justify-between gap-2 border-b pb-2">
                  <dt>Доставка</dt>
                  <dd>
                    {cart.deliveryPrice
                      ? formatKopecks(cart.deliveryPrice)
                      : "Бесплатно"}
                  </dd>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <dt>Сумма заказа</dt>
                <dd className="text-label">{subtotal}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt>К оплате</dt>
                <dd className="text-h4" aria-live="polite">
                  {delivery ? formatKopecks(cart.total) : subtotal}
                </dd>
              </div>
            </dl>
          </>
        ) : (
          <p className="text-body-sm text-muted">Корзина пуста</p>
        )}
      </section>
      <div className="bg-background rounded-2xl p-4">
        <InputField
          name="promoCode"
          aria-label="Промокод"
          placeholder="Промокод"
          leftSection={<IconTicket aria-hidden size={20} />}
          radius="md"
          disabled
        />
      </div>
      <Button
        type="submit"
        className="bg-primary-ink text-inverse-contrast min-h-11 rounded-2xl"
        variant="dark"
        disabled={disabled || !cart.count}
        fullWidth
      >
        Оформить заказ
      </Button>
    </aside>
  );
};
