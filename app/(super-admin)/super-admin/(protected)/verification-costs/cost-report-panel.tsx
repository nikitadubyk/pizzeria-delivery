"use client";

import { useState } from "react";
import { IconDownload } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import type { CostFilters } from "@/api-contracts/verification-costs";
import { Details } from "@/components/details";
import { Button, MonthPicker, VerificationCostList } from "@/components/ui";
import { ROUTES } from "@/config/routes";
import { useDownloadFile } from "@/hooks/use-download-file";
import { useSearchPagination } from "@/hooks/use-search-pagination";
import { CSV_CONTENT_TYPE } from "@/lib/verification-csv";
import {
  useGetVerificationCostsQuery,
  useLazyExportVerificationCostsQuery,
} from "@/store/api/super-admin.api";
import { COST_REPORT_LIMIT } from "./config";
import { InvoiceDialog } from "./invoice-dialog";
import { RestaurantFilter } from "./restaurant-filter";
import type {
  CostReportPanelProps,
  InvoiceSelection,
  RestaurantOption,
} from "./types";

export const CostReportPanel = ({ restaurantId }: CostReportPanelProps) => {
  const router = useRouter();
  const Heading = restaurantId ? "h2" : "h1";
  const [option, setOption] = useState<RestaurantOption | null>(null);
  const [month, setMonth] = useState<string | null>(null);
  const [selection, setSelection] = useState<InvoiceSelection | null>(null);
  const filters: CostFilters = {
    restaurantId: restaurantId ?? option?.value,
    month: month ?? undefined,
  };
  const [page, setPage] = useSearchPagination(JSON.stringify(filters));
  const query = useGetVerificationCostsQuery({
    ...filters,
    page,
    limit: COST_REPORT_LIMIT,
  });
  const report = query.currentData;
  const [exportCosts, { isFetching: exporting }] =
    useLazyExportVerificationCostsQuery();
  const downloadCsv = useDownloadFile(CSV_CONTENT_TYPE);

  async function exportCsv() {
    const result = await exportCosts(filters);
    if (result.isSuccess) {
      downloadCsv(result.data, `verification-costs-${month ?? "all"}.csv`);
    }
  }

  return (
    <section className="gap-md flex min-h-fit min-w-0 flex-1 flex-col md:min-h-[28rem]">
      <div className="gap-sm flex flex-wrap items-center justify-between">
        <Heading className="text-h3 text-text m-0">Расходы на вход</Heading>
        <Button
          variant="secondary"
          size="sm"
          leftSection={<IconDownload size={16} aria-hidden />}
          loading={exporting}
          disabled={!report?.pagination.total || query.isFetching}
          onClick={exportCsv}
        >
          Экспорт CSV
        </Button>
      </div>
      <div className="gap-sm flex flex-col sm:flex-row sm:items-end">
        {!restaurantId && (
          <RestaurantFilter value={option} onChange={setOption} />
        )}
        <MonthPicker
          className="sm:max-w-72"
          label="Месяц (UTC)"
          placeholder="Все месяцы"
          minDate="1000-01-01"
          maxDate="9999-12-31"
          value={month}
          onChange={setMonth}
        />
      </div>
      <Details
        className="flex min-h-0 flex-1 flex-col"
        query={query}
        errorMessage="Не удалось загрузить отчёт"
      >
        {report && (
          <VerificationCostList
            report={report}
            onPageChange={setPage}
            onRestaurant={
              restaurantId
                ? undefined
                : (id) => router.push(ROUTES.SUPER_ADMIN.restaurant(id))
            }
            onInvoice={(row) => setSelection({ row, mode: "issue" })}
            onHistory={(row) => setSelection({ row, mode: "history" })}
          />
        )}
      </Details>
      {selection && (
        <InvoiceDialog
          selection={selection}
          onClose={() => setSelection(null)}
        />
      )}
    </section>
  );
};
