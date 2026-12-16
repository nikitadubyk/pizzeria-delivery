import type { CostRow, CostTotals } from "@/api-contracts/verification-costs";
import { formatMonth } from "@/lib/date";
import { joinStrings } from "@/lib/join-strings";
import { formatKopecks } from "@/lib/money";
import { getBilledKopecks } from "@/lib/verification-costs";
import { Button } from "../button";
import type { TableColumn } from "../table";
import type { CostListActions } from "./types";

export const getCostSummary = (totals: CostTotals) =>
  [
    ["Попытки отправки", totals.sms + totals.flashCalls],
    ["Расходы", formatKopecks(totals.costKopecks)],
    ["Выставлено", formatKopecks(getBilledKopecks(totals))],
    ["К выставлению", formatKopecks(totals.unbilledKopecks)],
  ] as const;

export function getCostColumns({
  onInvoice,
  onHistory,
  onRestaurant,
}: CostListActions): TableColumn<CostRow>[] {
  const columns: TableColumn<CostRow>[] = [];
  if (onRestaurant) {
    columns.push({
      key: "name",
      header: "Ресторан",
      mobileLayout: "primary",
      render: (row) => (
        <>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onRestaurant(row.restaurantId)}
          >
            {row.restaurantName}
          </Button>
          <span className="text-caption text-muted block break-all">
            {row.slug}
          </span>
        </>
      ),
    });
  }
  columns.push(
    {
      key: "month",
      header: "Месяц (UTC)",
      render: (row) => (
        <time dateTime={row.month} className="whitespace-nowrap">
          {formatMonth(row.month)}
        </time>
      ),
    },
    {
      key: "sent",
      header: "SMS / FlashCall",
      align: "right",
      render: (row) => (
        <>
          {row.sms} / {row.flashCalls}
          {row.unresolved > 0 && (
            <span className="text-caption text-warning-active block">
              На сверке: {row.unresolved}
            </span>
          )}
        </>
      ),
    },
    {
      key: "cost",
      header: "Расходы",
      align: "right",
      render: (row) => formatKopecks(row.costKopecks),
    },
    {
      key: "billed",
      header: "Выставлено",
      align: "right",
      render: (row) => {
        const billed = getBilledKopecks(row);
        const amount = formatKopecks(billed);
        if (!billed) return amount;
        return (
          <Button
            size="sm"
            variant="ghost"
            aria-label={joinStrings(
              [
                `Счета за ${formatMonth(row.month)}`,
                row.restaurantName,
                amount,
              ],
              ", "
            )}
            onClick={() => onHistory(row)}
          >
            {amount}
          </Button>
        );
      },
    },
    {
      key: "balance",
      header: "К выставлению",
      align: "right",
      render: (row) => (
        <span className="text-label whitespace-nowrap">
          {formatKopecks(row.unbilledKopecks)}
        </span>
      ),
    },
    {
      key: "invoice",
      header: "Счёт",
      align: "right",
      mobileLayout: "full",
      render: (row) =>
        row.unbilledKopecks > 0 ? (
          <Button
            size="xs"
            className="w-full md:w-auto"
            onClick={() => onInvoice(row)}
          >
            Выставить счёт
          </Button>
        ) : row.billableKopecks > 0 ? (
          <Button size="xs" variant="ghost" onClick={() => onHistory(row)}>
            Все счета
          </Button>
        ) : (
          <span className="text-muted text-caption">Нет начислений</span>
        ),
    }
  );
  return columns;
}
