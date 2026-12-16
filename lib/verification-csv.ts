import type {
  CostTotals,
  CostRow,
  VerificationInvoiceDto,
} from "@/api-contracts/verification-costs";
import { fromKopecks } from "./money";
import { getBilledKopecks } from "./verification-costs";

export const CSV_CONTENT_TYPE = "text/csv; charset=utf-8";

type CsvCell = string | number;

const BOM = "\uFEFF";
const LINE_END = "\r\n";
const FORMULA_PREFIX = /^\s*[=+@-]|^[\t\r\n]/;

export function withCsvBom(csv: string): string {
  return csv.startsWith(BOM) ? csv : BOM + csv;
}

function escapeCell(value: CsvCell): string {
  const text = String(value);
  const safeText = FORMULA_PREFIX.test(text) ? "'" + text : text;
  return `"${safeText.replaceAll('"', '""')}"`;
}

function serializeCsv(rows: CsvCell[][]): string {
  const lines = rows.map((row) => row.map(escapeCell).join(";"));
  return withCsvBom(lines.join(LINE_END) + LINE_END);
}

const rubles = (kopecks: number) =>
  fromKopecks(kopecks).toFixed(2).replace(".", ",");

function costCells(row: CostTotals): CsvCell[] {
  return [
    row.sms,
    row.flashCalls,
    row.unresolved,
    rubles(row.costKopecks),
    rubles(row.billableKopecks),
    rubles(getBilledKopecks(row)),
    rubles(row.unbilledKopecks),
  ];
}

const reportHeaders = [
  "Месяц (UTC)",
  "Ресторан",
  "Slug",
  "ID ресторана",
  "SMS",
  "FlashCall",
  "На сверке",
  "Расходы, ₽",
  "Начислено, ₽",
  "Выставлено, ₽",
  "К выставлению, ₽",
];

function restaurantRow(row: CostRow): CsvCell[] {
  return [
    row.month,
    row.restaurantName,
    row.slug,
    row.restaurantId,
    ...costCells(row),
  ];
}

export function costsCsv(items: CostRow[], totals: CostTotals): string {
  return serializeCsv([
    reportHeaders,
    ...items.map(restaurantRow),
    ["Итого", "", "", "", ...costCells(totals)],
  ]);
}

export function invoiceCsv(invoice: VerificationInvoiceDto): string {
  return serializeCsv([
    [
      "Счёт №",
      "Дата (UTC)",
      "Ресторан",
      "ID ресторана",
      "Услуга",
      "Месяц (UTC)",
      "К оплате, ₽",
    ],
    [
      invoice.id,
      invoice.issuedAt,
      invoice.restaurantName,
      invoice.restaurantId,
      "Подтверждение входа по телефону",
      invoice.month,
      rubles(invoice.amountKopecks),
    ],
  ]);
}
