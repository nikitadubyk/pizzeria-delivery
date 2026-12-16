import { apiHandler } from "@/app/api/common/api-handler";
import { sessionRestaurantId } from "../request";
import { currentCustomer, logout } from "../session";

export const GET = apiHandler("Не удалось проверить сессию", async (request) =>
  currentCustomer(await sessionRestaurantId(request))
);

export const DELETE = apiHandler("Не удалось выйти", async (request) => {
  await logout(await sessionRestaurantId(request));
  return null;
});
