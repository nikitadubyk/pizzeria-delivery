import { guestCartHash, setGuestCookie } from "../../cart/guest";
import { verifyCode } from "../auth.service";
import { customerPost } from "../request";
import { setSessionCookie } from "../session";
import { verifySchema } from "../validation";

export const POST = customerPost(
  "Не удалось подтвердить код",
  verifySchema,
  async (restaurantId, input) => {
    const guestHash = await guestCartHash(restaurantId);
    const { customer, session } = await verifyCode(
      restaurantId,
      input,
      guestHash
    );
    await setSessionCookie(restaurantId, session);
    if (guestHash) await setGuestCookie(restaurantId, "");
    return customer;
  }
);
