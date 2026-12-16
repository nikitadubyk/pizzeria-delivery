"use client";

import { Button } from "@/components/ui";
import { useDownloadFile } from "@/hooks/use-download-file";
import { formatDateTime } from "@/lib/date";
import { formatKopecks } from "@/lib/money";
import { CSV_CONTENT_TYPE, invoiceCsv } from "@/lib/verification-csv";
import type { InvoiceProps } from "./types";

export const Invoice = ({ invoice }: InvoiceProps) => {
  const downloadCsv = useDownloadFile(CSV_CONTENT_TYPE);
  return (
    <div className="gap-sm bg-surface-muted p-md flex flex-wrap items-center justify-between rounded-lg">
      <div className="min-w-0">
        <span className="text-label text-text">
          № {invoice.id} от {formatDateTime(invoice.issuedAt)}
        </span>
        <p className="text-body-sm text-text m-0 break-words">
          {invoice.restaurantName}
        </p>
        <p className="text-h5 text-text m-0">
          {formatKopecks(invoice.amountKopecks)}
        </p>
      </div>
      <Button
        size="sm"
        variant="secondary"
        onClick={() =>
          downloadCsv(invoiceCsv(invoice), `invoice-${invoice.id}.csv`)
        }
      >
        Скачать CSV
      </Button>
    </div>
  );
};
