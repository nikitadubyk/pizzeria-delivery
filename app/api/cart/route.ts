import { addCartItem, updateCartItem, removeCartItems } from "@/lib/cart";
import { apiHandler } from "../common/api-handler";
import { validateRequestBody } from "../common/validate-request";
import { changeCart } from "./cart.service";
import { selectionSchema, editSchema, removeSchema } from "./cart.validation";

export const POST = apiHandler("Не удалось добавить товар", async (request) => {
  const item = await validateRequestBody(request, selectionSchema);
  return changeCart(request, (items) => addCartItem(items, item));
});

export const PATCH = apiHandler(
  "Не удалось изменить позицию",
  async (request) => {
    const patch = await validateRequestBody(request, editSchema);
    return changeCart(request, (items) => updateCartItem(items, patch));
  }
);

export const DELETE = apiHandler(
  "Не удалось удалить товары",
  async (request) => {
    const { target, id } = await validateRequestBody(request, removeSchema);
    return changeCart(request, (items) =>
      removeCartItems(
        items,
        target === "line" ? { target, id: id! } : { target }
      )
    );
  }
);
