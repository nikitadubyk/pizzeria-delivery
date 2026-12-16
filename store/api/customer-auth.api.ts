import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { Challenge as AltchaChallenge } from "altcha-lib";
import { RESTAURANT_SLUG_HEADER } from "@/api-contracts/restaurants";
import type {
  CaptchaRequest,
  Challenge,
  SendCodeRequest,
  VerifyCodeRequest,
} from "@/api-contracts/customer-auth";

type CustomerRequest<T> = { slug: string; input: T };

function post(
  url: string,
  slug: string,
  body: CaptchaRequest | SendCodeRequest | VerifyCodeRequest
) {
  return {
    url,
    method: "POST",
    headers: { [RESTAURANT_SLUG_HEADER]: slug },
    body,
  };
}

export const customerAuthApi = createApi({
  reducerPath: "customerAuthApi",
  baseQuery: fetchBaseQuery({
    baseUrl: "/api/customer-auth",
    credentials: "same-origin",
    timeout: 25000,
  }),
  endpoints: (builder) => ({
    session: builder.query<boolean, string>({
      query: (slug) => ({
        url: "session",
        headers: { [RESTAURANT_SLUG_HEADER]: slug },
      }),
      transformResponse: (customer) => !!customer,
    }),
    sendCode: builder.mutation<Challenge, CustomerRequest<CaptchaRequest>>({
      async queryFn({ slug, input }, _api, _options, baseQuery) {
        const proof = await baseQuery(post("challenge", slug, input));
        if (proof.error) return { error: proof.error };
        let captchaToken: string;
        try {
          const { solveCaptcha } =
            await import("@/components/customer-auth/solve-captcha");
          captchaToken = await solveCaptcha(proof.data as AltchaChallenge);
        } catch {
          return { error: { status: "CUSTOM_ERROR", error: "CAPTCHA_FAILED" } };
        }
        const result = await baseQuery(
          post("send", slug, { ...input, captchaToken })
        );
        return result.error
          ? { error: result.error }
          : { data: result.data as Challenge };
      },
    }),
    verifyCode: builder.mutation<void, CustomerRequest<VerifyCodeRequest>>({
      query: ({ slug, input }) => post("verify", slug, input),
      transformResponse: () => undefined,
    }),
    logout: builder.mutation<null, string>({
      query: (slug) => ({
        url: "session",
        method: "DELETE",
        headers: {
          [RESTAURANT_SLUG_HEADER]: slug,
          "Content-Type": "application/json",
        },
      }),
    }),
  }),
});
