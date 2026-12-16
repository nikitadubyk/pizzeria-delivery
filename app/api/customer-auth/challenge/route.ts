import { issueCaptcha } from "../captcha";
import { customerPost } from "../request";
import { captchaSchema } from "../validation";

export const POST = customerPost(
  "Не удалось начать проверку",
  captchaSchema,
  issueCaptcha
);
