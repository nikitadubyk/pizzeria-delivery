import assert from "node:assert/strict";
import test from "node:test";
import { configureStore } from "@reduxjs/toolkit";
import { createChallenge } from "altcha-lib";
import { deriveKey } from "altcha-lib/algorithms/pbkdf2";
import {
  authError,
  codeStepMessage,
  isTerminalVerificationError,
} from "@/components/customer-auth/helpers";
import { customerAuthApi as api } from "./customer-auth.api";

test("customer RTK mutations use only the restaurant header and same-origin cookies", async (t) => {
  const store = configureStore({
    reducer: { [api.reducerPath]: api.reducer },
    middleware: (getDefault) => getDefault().concat(api.middleware),
  });
  // Resolve browser-relative URLs in the Node test environment.
  const NativeRequest = globalThis.Request;
  globalThis.Request = class extends NativeRequest {
    constructor(input: RequestInfo | URL, init?: RequestInit) {
      super(
        typeof input === "string"
          ? new URL(input, "https://pizza.test")
          : input,
        init
      );
    }
  };
  t.after(() => {
    globalThis.Request = NativeRequest;
    store.dispatch(api.util.resetApiState());
  });
  const requests: Request[] = [];
  const proof = await createChallenge({
    algorithm: "PBKDF2/SHA-256",
    cost: 1,
    keyPrefix: "0",
    deriveKey,
  });
  t.mock.method(globalThis, "fetch", async (request: Request) => {
    requests.push(request);
    if (request.url.endsWith("/challenge")) return Response.json(proof);
    if (request.url.endsWith("/send"))
      return Response.json({ error: "Запрос уже обработан" }, { status: 409 });
    if (request.url.endsWith("/session") && request.method === "POST")
      return Response.json({ renewAfterMs: 86400000 });
    return Response.json(null);
  });
  const slug = "pizzeria";
  const input = { phone: "+79161234567", requestId: crypto.randomUUID() };
  const { sendCode, verifyCode, renewSession, logout } = api.endpoints;
  const result = await store.dispatch(sendCode.initiate({ slug, input }));
  assert.deepEqual(result.error, {
    status: 409,
    data: { error: "Запрос уже обработан" },
  });
  const verification = { attemptId: crypto.randomUUID(), code: "0123" };
  await store
    .dispatch(verifyCode.initiate({ slug, input: verification }))
    .unwrap();
  assert.deepEqual(await store.dispatch(renewSession.initiate(slug)).unwrap(), {
    renewAfterMs: 86400000,
  });
  assert.equal(requests[3].body, null);
  await store.dispatch(logout.initiate(slug)).unwrap();
  assert.deepEqual(
    requests.map((r) => [r.method, r.url]),
    [
      ["POST", "https://pizza.test/api/customer-auth/challenge"],
      ["POST", "https://pizza.test/api/customer-auth/send"],
      ["POST", "https://pizza.test/api/customer-auth/verify"],
      ["POST", "https://pizza.test/api/customer-auth/session"],
      ["DELETE", "https://pizza.test/api/customer-auth/session"],
    ]
  );
  for (const request of requests) {
    assert.equal(request.headers.get("X-Restaurant-Slug"), slug);
    assert.equal(
      request.headers.get("content-type"),
      request.url.endsWith("/session") ? null : "application/json"
    );
    assert.equal(request.headers.has("authorization"), false);
    assert.equal(request.credentials, "same-origin");
  }
  assert.deepEqual(await requests[0].json(), input);
  const { captchaToken, ...sent } = await requests[1].json();
  assert.deepEqual(sent, input);
  assert.deepEqual(
    JSON.parse(captchaToken).challenge,
    JSON.parse(JSON.stringify(proof))
  );
  assert.deepEqual(await requests[2].json(), verification);
});

test("only terminal verification errors disable code entry", () => {
  for (const code of [
    "CODE_EXPIRED",
    "ATTEMPTS_EXHAUSTED",
    "CUSTOMER_DISABLED",
  ]) {
    assert.ok(
      isTerminalVerificationError(authError({ status: 400, data: { code } }))
    );
  }
  assert.ok(
    !isTerminalVerificationError(
      authError({
        status: 400,
        data: { code: "CODE_INVALID" },
      })
    )
  );
  assert.ok(!isTerminalVerificationError(authError({ status: "FETCH_ERROR" })));
});

test("expiry replaces an old invalid-code message but preserves resend and account errors", () => {
  const invalid = authError({
    data: { code: "CODE_INVALID", error: "Неверный код" },
  });
  assert.equal(codeStepMessage(invalid, false), "Неверный код");
  assert.equal(codeStepMessage(invalid, true), "Код истёк. Запросите новый.");
  assert.equal(
    codeStepMessage(null, false, "Отправка отклонена"),
    "Отправка отклонена"
  );
  for (const code of ["CUSTOMER_DISABLED", "ATTEMPTS_EXHAUSTED", undefined]) {
    const error = authError({ data: { code, error: "Ошибка" } });
    assert.equal(codeStepMessage(error, true), "Ошибка");
  }
  const captcha = authError({
    status: "CUSTOM_ERROR",
    error: "CAPTCHA_FAILED",
  });
  assert.equal(captcha.message, authError(new Error()).message);
});
