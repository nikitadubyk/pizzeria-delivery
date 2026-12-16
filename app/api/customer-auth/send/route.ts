import { sendCode } from "../auth.service";
import { customerClientIp, customerPost } from "../request";
import { sendSchema } from "../validation";

export const POST = customerPost(
  "Не удалось отправить код",
  sendSchema,
  (restaurantId, input, request) =>
    sendCode(restaurantId, input, customerClientIp(request.headers))
);
