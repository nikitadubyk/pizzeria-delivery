import { apiHandler } from "../../common/api-handler";
import { validateRequestBody } from "../../common/validate-request";
import { refreshCart } from "../cart.service";
import { refreshSchema } from "../cart.validation";

export const POST = apiHandler(
  "Не удалось обновить корзину",
  async (request) => {
    await validateRequestBody(request, refreshSchema);
    return refreshCart(request);
  }
);
