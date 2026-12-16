"use client";

import { Table } from "../table";
import { getCostColumns, getCostSummary } from "./config";
import type { VerificationCostListProps } from "./types";
export type { VerificationCostListProps } from "./types";

export const VerificationCostList = ({
  report: { items, totals, pagination },
  onPageChange,
  ...actions
}: VerificationCostListProps) => (
  <div className="gap-md flex min-h-0 min-w-0 flex-1 flex-col">
    <dl
      className="bg-surface-muted gap-md p-md m-0 grid grid-cols-2 rounded-xl md:grid-cols-4"
      aria-label="Итого по всей выборке"
    >
      {getCostSummary(totals).map(([label, value]) => (
        <div key={label}>
          <dt className="text-caption-strong text-muted">{label}</dt>
          <dd className="text-h4 m-0 tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
    {totals.unresolved > 0 && (
      <p className="text-body-sm text-warning-active m-0">
        На сверке: {totals.unresolved}. Эти отправки пока не включены в суммы.
      </p>
    )}
    <Table
      ariaLabel="Расходы на подтверждение входа"
      rows={items}
      columns={getCostColumns(actions)}
      getRowKey={(row) => row.restaurantId + "-" + row.month}
      minWidth={actions.onRestaurant ? 950 : 780}
      emptyState="Нет отправок за выбранный период"
      pagination={{
        ariaLabel: "Страницы отчёта",
        value: pagination.page,
        total: Math.max(pagination.totalPages, 1),
        onChange: onPageChange,
        withEdges: true,
      }}
    />
  </div>
);
