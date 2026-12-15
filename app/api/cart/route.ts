import { addCartItem, updateCartItem, removeCartItems } from "@/lib/cart";
import { apiHandler } from "../common/api-handler";
import { validateRequestBody } from "../common/validate-request";
import { cartRestaurant, priceCart } from "./cart.service";
import { addSchema, editSchema, removeSchema } from "./cart.validation";

export const POST = apiHandler("Не удалось добавить товар", async (request) => {
  const { items, ...item } = await validateRequestBody(request, addSchema);
  return priceCart(await cartRestaurant(request), addCartItem(items, item));
});

export const PATCH = apiHandler(
  "Не удалось изменить позицию",
  async (request) => {
    const { items, ...patch } = await validateRequestBody(request, editSchema);
    return priceCart(
      await cartRestaurant(request),
      updateCartItem(items, patch)
    );
  }
);

export const DELETE = apiHandler(
  "Не удалось удалить товары",
  async (request) => {
    const { items, target, id } = await validateRequestBody(
      request,
      removeSchema
    );
    return priceCart(
      await cartRestaurant(request),
      removeCartItems(
        items,
        target === "line" ? { target, id: id! } : { target }
      )
    );
  }
);
