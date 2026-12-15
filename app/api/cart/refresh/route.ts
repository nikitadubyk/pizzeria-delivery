import { apiHandler } from "../../common/api-handler";
import { validateRequestBody } from "../../common/validate-request";
import { cartRestaurant, priceCart } from "../cart.service";
import { refreshSchema } from "../cart.validation";

export const POST = apiHandler(
  "Не удалось обновить корзину",
  async (request) => {
    const cart = await validateRequestBody(request, refreshSchema);
    return priceCart(await cartRestaurant(request), cart);
  }
);
