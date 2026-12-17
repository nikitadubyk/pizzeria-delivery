import { apiHandler } from "@/app/api/common/api-handler";
import { sessionRestaurantId } from "../request";
import { logout, storefrontSession } from "../session";

export const POST = apiHandler("Не удалось продлить сессию", async (request) =>
  storefrontSession(await sessionRestaurantId(request), { renew: true })
);

export const DELETE = apiHandler("Не удалось выйти", async (request) => {
  await logout(await sessionRestaurantId(request));
  return null;
});
