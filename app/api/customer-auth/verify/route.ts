import { verifyCode } from "../auth.service";
import { customerPost } from "../request";
import { setSessionCookie } from "../session";
import { verifySchema } from "../validation";

export const POST = customerPost(
  "Не удалось подтвердить код",
  verifySchema,
  async (restaurantId, input) => {
    const { customer, session } = await verifyCode(restaurantId, input);
    await setSessionCookie(restaurantId, session);
    return customer;
  }
);
