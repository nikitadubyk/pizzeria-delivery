"use client";

import { Details } from "@/components/details";
import { Button, Dialog } from "@/components/ui";
import { formatMonth } from "@/lib/date";
import { joinStrings } from "@/lib/join-strings";
import { formatKopecks } from "@/lib/money";
import { getBilledKopecks } from "@/lib/verification-costs";
import {
  useGetVerificationInvoicesQuery,
  useIssueVerificationInvoiceMutation,
} from "@/store/api/super-admin.api";
import { invoiceDialogTitles } from "./config";
import { Invoice } from "./invoice";
import type { InvoiceDialogProps } from "./types";

export const InvoiceDialog = ({
  selection: { row, mode },
  onClose,
}: InvoiceDialogProps) => {
  const { restaurantId, month, unbilledKopecks } = row;
  const history = mode === "history";
  const query = useGetVerificationInvoicesQuery(
    { restaurantId, month },
    { skip: !history }
  );
  const [issue, { isLoading, data: invoice }] =
    useIssueVerificationInvoiceMutation();
  async function confirm() {
    const result = await issue({
      restaurantId,
      month,
      expectedKopecks: unbilledKopecks,
      expectedBilledKopecks: getBilledKopecks(row),
    });
    if (result.error && "status" in result.error && result.error.status === 409)
      onClose();
  }
  const state = invoice ? "issued" : mode;
  const confirming = state === "issue";
  return (
    <Dialog
      opened
      onClose={() => {
        if (!isLoading) onClose();
      }}
      closeButtonProps={{ disabled: isLoading }}
      title={invoiceDialogTitles[state]}
      description={joinStrings(
        [row.restaurantName, row.slug, formatMonth(month)],
        " · "
      )}
      actions={
        <>
          <Button variant="secondary" disabled={isLoading} onClick={onClose}>
            {confirming ? "Отмена" : "Закрыть"}
          </Button>
          {confirming && (
            <Button loading={isLoading} onClick={confirm}>
              Выставить счёт
            </Button>
          )}
        </>
      }
    >
      {history ? (
        <Details query={query}>
          <div className="gap-sm grid">
            {query.currentData?.map((item) => (
              <Invoice invoice={item} key={item.id} />
            ))}
          </div>
        </Details>
      ) : invoice ? (
        <Invoice invoice={invoice} />
      ) : (
        <>
          <p className="text-h4 text-text m-0">
            К оплате: {formatKopecks(unbilledKopecks)}
          </p>
          <p className="text-body-sm text-muted m-0">
            В счёт войдут подтверждённые отправки SMS и FlashCall, за которые
            ещё не выставляли счёт. После создания его можно скачать и передать
            ресторану.
          </p>
        </>
      )}
    </Dialog>
  );
};
