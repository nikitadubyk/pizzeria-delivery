import { HttpStatus } from "@/app/api/common/api-response";
import {
  validateRequestBody,
  validateSearchParams,
} from "@/app/api/common/validate-request";
import { superAdminHandler } from "../../auth";
import { createInvoice, readInvoices } from "../cost.repository";
import { invoiceSchema, periodSchema } from "../cost.validation";
import { toInvoiceDto } from "../cost.mapper";

export const GET = superAdminHandler(
  "Не удалось загрузить счета",
  async (db, request) => {
    const period = await validateSearchParams(request, periodSchema);
    return (await readInvoices(db, period)).map(toInvoiceDto);
  }
);

export const POST = superAdminHandler(
  "Не удалось выставить счёт",
  async (db, request) => {
    const input = await validateRequestBody(request, invoiceSchema);
    return toInvoiceDto(await createInvoice(db, input));
  },
  HttpStatus.CREATED
);
