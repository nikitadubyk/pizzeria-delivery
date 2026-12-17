import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import dayjs from "dayjs";
import { solveCaptcha } from "@/components/customer-auth/solve-captcha";
import { sendCode } from "./auth.service";
import { issueCaptcha, verifyCaptcha } from "./captcha";
import { authConfig, authKeys, hourlyLimits } from "./config";
import { digest, enforceLimits, nextStep, secondsLeft } from "./policy";
import {
  authHostAllowed,
  assertCustomerRequest,
  customerClientIp,
} from "./request";
import { prepareSession } from "./session";
import { POST as renewRequest } from "./session/route";
import { parseDelivery, smsPilot } from "./smspilot";
import {
  captchaSchema,
  sendSchema,
  verifySchema,
  reportQuery,
} from "./validation";
import { POST as verifyRequest } from "./verify/route";

test("Russian phone normalized, foreign +7 and malformed values rejected", async () => {
  const input = {
    requestId: randomUUID(),
    phone: "8 (916) 123-45-67",
    restaurantId: "forged",
  };
  assert.deepEqual(
    await captchaSchema.validate(input, { stripUnknown: true }),
    {
      phone: "+79161234567",
      requestId: input.requestId,
    }
  );
  const uppercase = await captchaSchema.validate({
    ...input,
    requestId: input.requestId.toUpperCase(),
  });
  assert.equal(uppercase.requestId, input.requestId);
  for (const phone of [
    "+77011234567",
    "+380501234567",
    "1234",
    "++79161234567",
    "foo",
  ])
    assert.equal(await captchaSchema.isValid({ ...input, phone }), false);
});

test("verify accepts only four or six digits and the report requires an ordered UTC interval", async () => {
  const attemptId = randomUUID();
  for (const code of ["0123", "123456"])
    assert.ok(await verifySchema.isValid({ attemptId, code }));
  for (const code of [1234, "12345", "00000x"])
    assert.equal(await verifySchema.isValid({ attemptId, code }), false);
  const period = {
    restaurantId: "r",
    from: "2026-12-01T00:00:00Z",
    to: "2027-01-01T00:00:00Z",
  };
  assert.ok(await reportQuery.isValid(period));
  assert.ok(
    await reportQuery.isValid({ ...period, from: "2024-02-29T00:00:00.123Z" })
  );
  for (const from of [
    "2026-02-31T00:00:00Z",
    "2026-11-31T00:00:00Z",
    "2025-02-29T00:00:00Z",
  ]) {
    assert.equal(await reportQuery.isValid({ ...period, from }), false);
  }
  assert.equal(
    await reportQuery.isValid({ ...period, to: period.from }),
    false
  );
});

test("paid storefront host must belong to the requested restaurant, even with a valid origin", () => {
  const before = process.env;
  try {
    process.env = {
      ...before,
      CUSTOMER_AUTH_PROVIDER: "smspilot",
      CUSTOMER_AUTH_ORIGINS: JSON.stringify({
        a: "https://a.example",
        b: "https://b.example",
      }),
    };
    assert.ok(authHostAllowed("a", "a.example"));
    assert.ok(!authHostAllowed("b", "a.example"));
    assert.ok(!authHostAllowed("a", "a.example@b.example"));
    assert.ok(!authHostAllowed("c", "a.example"));
    const post = (headers: Record<string, string>) =>
      assertCustomerRequest(
        new Request("http://localhost:3000/api/customer-auth/send", {
          method: "POST",
          headers: {
            host: "a.example",
            "content-type": "application/json",
            ...headers,
          },
        })
      );
    post({ origin: "https://a.example" });
    assert.throws(() => post({}));
    assert.throws(() => post({ origin: "null" }));
    assert.throws(() => post({ origin: "https://b.example" }));
    assert.throws(() =>
      post({ origin: "https://a.example", "sec-fetch-site": "cross-site" })
    );
    process.env.CUSTOMER_AUTH_ORIGINS = "{";
    assert.ok(!authHostAllowed("a", "a.example"));
  } finally {
    process.env = before;
  }
});

test("only the configured ngrok tunnel trusts the last forwarded IP", () => {
  const before = process.env;
  const host = "auth.ngrok-free.dev";
  const headers = new Headers({
    host,
    "x-real-ip": "192.0.2.1",
    "x-forwarded-for": "192.0.2.2, 198.51.100.4",
  });
  try {
    process.env = { ...before, CUSTOMER_AUTH_NGROK_HOST: host };
    assert.equal(customerClientIp(headers), "198.51.100.4");
    headers.set("x-forwarded-for", "2001:db8::1");
    assert.equal(customerClientIp(headers), "2001:db8::1");
    headers.delete("x-forwarded-for");
    assert.equal(customerClientIp(headers), null);
    headers.set("x-forwarded-for", "198.51.100.4");
    headers.set("host", "other.ngrok-free.dev");
    assert.equal(customerClientIp(headers), "192.0.2.1");
    delete process.env.CUSTOMER_AUTH_NGROK_HOST;
    headers.set("host", host);
    assert.equal(customerClientIp(headers), "192.0.2.1");
    headers.delete("x-real-ip");
    assert.equal(customerClientIp(headers), null);
  } finally {
    process.env = before;
  }
});

test("mock cannot be configured in production", () => {
  const original = process.env;
  try {
    process.env = {
      ...original,
      NODE_ENV: "production",
      CUSTOMER_AUTH_SECRET: "x".repeat(32),
      CUSTOMER_AUTH_PROVIDER: "mock",
    };
    assert.throws(authConfig);
  } finally {
    process.env = original;
  }
});

test("customer routes require a single valid restaurant header even with a query slug", async () => {
  for (const slug of [undefined, "BAD", "a,b", "a/b", "a--b"]) {
    const headers = new Headers({
      host: "localhost",
      origin: "https://localhost",
    });
    if (slug) headers.set("X-Restaurant-Slug", slug);
    const result = await renewRequest(
      new Request("https://localhost/api/customer-auth/session?slug=a", {
        method: "POST",
        headers,
      })
    );
    assert.equal(result.status, 400);
  }
});

test("session renewal rejects a foreign origin before looking up a session", async () => {
  const response = await renewRequest(
    new Request("https://a.example/api/customer-auth/session", {
      method: "POST",
      headers: {
        host: "a.example",
        origin: "https://b.example",
        "X-Restaurant-Slug": "a",
      },
    })
  );
  assert.equal(response.status, 403);
});

test("verification still requires a JSON content type", async () => {
  const response = await verifyRequest(
    new Request("https://a.example/api/customer-auth/verify", {
      method: "POST",
      headers: { host: "a.example", origin: "https://a.example" },
      body: "{}",
    })
  );
  assert.equal(response.status, 403);
});

test("rejects foreign origins before reading a verification code", async () => {
  const request = new Request("https://a.example/api/customer-auth/verify", {
    method: "POST",
    headers: {
      host: "a.example",
      "X-Restaurant-Slug": "a",
      origin: "https://b.example",
      "content-type": "application/json",
    },
    body: "invalid json",
  });
  const result = await verifyRequest(request);
  assert.equal(result.status, 403);
  assert.equal(request.bodyUsed, false);
});

test("session cookie and database use the same lifetime and only a digest goes to storage", (t) => {
  const before = process.env;
  t.after(() => {
    process.env = before;
  });
  process.env = {
    ...before,
    NODE_ENV: "test",
    CUSTOMER_AUTH_PROVIDER: "mock",
    CUSTOMER_AUTH_SECRET: randomUUID(),
    CUSTOMER_SESSION_DAYS: "7",
  };
  const config = authConfig();
  const start = dayjs();
  const { cookie, record } = prepareSession(config);
  assert.equal(cookie.maxAge, 7 * 86400);
  assert.ok(
    !dayjs(record.expiresAt).isBefore(start.add(cookie.maxAge, "second"))
  );
  assert.ok(
    !dayjs(record.expiresAt).isAfter(dayjs().add(cookie.maxAge, "second"))
  );
  assert.equal(record.tokenHash, digest(config, "session", cookie.token));
  assert.ok(!("token" in record));
  assert.notEqual(prepareSession(config).cookie.token, cookie.token);
  delete process.env.CUSTOMER_SESSION_DAYS;
  assert.equal(authConfig().sessionSeconds, 90 * 86400);
  for (const value of ["0", "-1", "3.5", "invalid"]) {
    process.env.CUSTOMER_SESSION_DAYS = value;
    assert.throws(authConfig, /CUSTOMER_SESSION_DAYS/);
    assert.equal(digest(authKeys(), "session", cookie.token), record.tokenHash);
  }
});

test("each hourly limit blocks the next send independently", () => {
  const usage = { ip: 0, phone: 0, restaurant: 0, platform: 0 };
  for (const [key, limit] of Object.entries(hourlyLimits)) {
    enforceLimits({ ...usage, [key]: limit - 1 });
    assert.throws(() => enforceLimits({ ...usage, [key]: limit }), /лимит/);
  }
});

test("cannot skip, race or replay resend steps", () => {
  const current = {
    currentAttemptId: "abc",
    retryAt: dayjs(60000).toDate(),
    expiresAt: dayjs(180000).toDate(),
    verifiedAt: null,
    step: 0,
  };
  assert.equal(secondsLeft(current.retryAt, dayjs(59999)), 1);
  assert.equal(secondsLeft(current.retryAt, dayjs(60000)), 0);
  assert.equal(secondsLeft(current.retryAt, dayjs(61000)), 0);
  assert.throws(() => nextStep(current, "abc", dayjs(59999)));
  assert.throws(() => nextStep(current, undefined, dayjs(59999)));
  assert.throws(() => nextStep(current, "old", dayjs(60000)));
  assert.equal(nextStep(current, "abc", dayjs(60000)), 1);
  assert.equal(nextStep(current, undefined, dayjs(60000)), 1);
  assert.equal(nextStep({ ...current, step: 1 }, undefined, dayjs(60000)), 2);
  assert.equal(nextStep({ ...current, step: 2 }, undefined, dayjs(60000)), 0);
  assert.equal(nextStep({ ...current, step: 1 }, "abc", dayjs(180000)), 2);
  assert.equal(nextStep(current, undefined, dayjs(180000)), 0);
  assert.equal(
    nextStep({ ...current, verifiedAt: new Date(1) }, undefined, dayjs(60000)),
    0
  );
  assert.throws(() => nextStep({ ...current, step: 2 }, "abc", dayjs(60000)));
});

test("SMSPILOT accounting handles rejection, fractional rubles and uncertain cost", () => {
  assert.equal(parseDelivery({ error: { code: 111 } }).costKopecks, 0);
  const send = [{ server_id: "22", status: "0" }];
  assert.equal(parseDelivery({ send }).status, "UNKNOWN");
  assert.equal(
    parseDelivery(
      { send: [{ ...send[0], phone: "79161234568" }], cost: "1.09" },
      "79161234567"
    ).status,
    "UNKNOWN"
  );
  assert.equal(parseDelivery({ send, cost: "1.09" }).costKopecks, 109);
  assert.equal(parseDelivery({ send, cost: "3.1" }).costKopecks, 310);
});

test("SMSPILOT failures keep only safe diagnostics and never retry", async (t) => {
  const before = process.env;
  const secret = "private-api-key";
  process.env = {
    ...before,
    SMSPILOT_API_KEY: secret,
    SMSPILOT_SENDER: "TEST",
  };
  t.after(() => {
    process.env = before;
  });
  const input = {
    phone: "+79161234567",
    code: "4826",
    method: "FLASHCALL" as const,
  };
  const sensitive = [secret, input.phone, input.code].join(" ");
  const provider = smsPilot();
  const responses = [
    new DOMException(sensitive, "TimeoutError"),
    new TypeError(sensitive),
    new Response(sensitive),
    new Response(sensitive, { status: 502 }),
    Response.json(
      { error: { code: "111", description: sensitive } },
      { status: 400 }
    ),
    Response.json({ error: { code: "111", description: sensitive } }),
    Response.json({ error: { code: input.code } }),
  ];
  const fetch = t.mock.method(globalThis, "fetch", async () => {
    const response = responses.shift();
    if (!(response instanceof Response)) throw response;
    return response;
  });
  for (const [reason, httpStatus, code, status] of [
    ["TIMEOUT", undefined, null, "UNKNOWN"],
    ["NETWORK_ERROR", undefined, null, "UNKNOWN"],
    ["INVALID_JSON", 200, null, "UNKNOWN"],
    ["HTTP_ERROR", 502, null, "UNKNOWN"],
    ["HTTP_ERROR", 400, 111, "UNKNOWN"],
    ["PROVIDER_REJECTED", 200, 111, "REJECTED"],
    ["PROVIDER_REJECTED", 200, null, "REJECTED"],
  ] as const) {
    const result = await provider.send(input);
    assert.equal(result.status, status);
    assert.equal(result.failureReason, reason);
    assert.equal(result.httpStatus, httpStatus);
    assert.equal(result.providerErrorCode ?? null, code);
    for (const value of [secret, input.phone.slice(1), input.code])
      assert.ok(!JSON.stringify(result).includes(value));
  }
  assert.equal(fetch.mock.callCount(), 7);
});

test("SMSPILOT distinguishes malformed operation, recipient, status, cost and item rejection", () => {
  const item = { server_id: "31", status: "0", phone: "79161234567" };
  assert.equal(parseDelivery({}).failureReason, "INVALID_RESPONSE");
  assert.equal(
    parseDelivery({ send: [{}] }).failureReason,
    "INVALID_OPERATION_ID"
  );
  assert.equal(
    parseDelivery({ send: [item] }, "79161234568").failureReason,
    "RECIPIENT_MISMATCH"
  );
  assert.equal(parseDelivery({ send: [item] }).failureReason, "INVALID_COST");
  assert.equal(
    parseDelivery({ send: [{ ...item, status: "-1" }] }).failureReason,
    "UNEXPECTED_STATUS"
  );
  const rejection = parseDelivery({
    send: [{ ...item, status: "-2", error: "212" }],
  });
  assert.equal(rejection.failureReason, "PROVIDER_REJECTED");
  assert.equal(rejection.providerErrorCode, 212);
});

test("contradictory provider responses cannot release money or activate a code", () => {
  const item = { server_id: "22", status: "0", price: "1.09" };
  for (const data of [
    { send: [item], error: { code: 111 } },
    { send: [item, item] },
    { send: [{ ...item, status: "-2" }], cost: "1.09" },
    { send: [{ ...item, server_id: "0" }] },
  ]) {
    const result = parseDelivery(data);
    assert.equal(result.status, "UNKNOWN");
    assert.equal(result.costKopecks, null);
  }
});

test("SMSPILOT success requires consistent costs and no item error", () => {
  const item = { server_id: "22", status: "0", price: "1.09" };
  for (const [error, code] of [
    [212, 212],
    ["212", 212],
    ["invalid", null],
    [[212], null],
  ] as const) {
    const delivery = parseDelivery({ send: [{ ...item, error }] });
    assert.equal(delivery.status, "UNKNOWN");
    assert.equal(delivery.failureReason, "CONFLICTING_RESPONSE");
    assert.equal(delivery.costKopecks, null);
    assert.equal(delivery.operationId, "22");
    assert.equal(delivery.providerErrorCode, code);
  }
  for (const cost of ["0.00", "1.10", "bad"]) {
    const result = parseDelivery({ send: [item], cost });
    assert.equal(result.status, "UNKNOWN");
    assert.equal(result.costKopecks, null);
  }
  for (const error of [0, "0", undefined]) {
    const result = parseDelivery({ send: [{ ...item, error }], cost: 1.09 });
    assert.equal(result.status, "ACCEPTED");
    assert.equal(result.costKopecks, 109);
  }
});

test("malformed SMSPILOT identifiers, status and recipient cannot confirm a send", () => {
  const item = { server_id: "12", status: "0", phone: "79161234567" };
  for (const field of ["server_id", "status", "phone"] as const) {
    const response = {
      send: [{ ...item, [field]: [item[field]] }],
      cost: "2.05",
    };
    const delivery = parseDelivery(response, item.phone);
    assert.equal(delivery.status, "UNKNOWN");
    assert.equal(delivery.costKopecks, null);
  }
  assert.equal(parseDelivery({ error: { code: [111] } }).status, "UNKNOWN");
});

test("ALTCHA binds a short-lived proof to one tenant, phone, action and provider", async (t) => {
  const before = process.env;
  process.env = {
    ...before,
    NODE_ENV: "test",
    CUSTOMER_AUTH_PROVIDER: "mock",
    CUSTOMER_AUTH_SECRET: randomUUID(),
    ALTCHA_SECRET: randomUUID(),
  };
  t.after(() => {
    process.env = before;
  });
  const input = {
    phone: "+79161234567",
    requestId: randomUUID(),
    previousAttemptId: randomUUID(),
  };
  const challenge = await issueCaptcha("a", input);
  assert.ok(!JSON.stringify(challenge).includes(input.phone));
  const captchaToken = await solveCaptcha(challenge);
  const send = { ...input, captchaToken };
  await verifyCaptcha("a", send, "mock");
  assert.ok(await sendSchema.isValid(send));
  assert.ok(!(await sendSchema.isValid(input)));
  assert.ok(
    !(await sendSchema.isValid({ ...input, captchaToken: "x".repeat(2049) }))
  );
  await assert.rejects(verifyCaptcha("b", send, "mock"));
  await assert.rejects(verifyCaptcha("a", send, "smspilot"));
  const payload = JSON.parse(captchaToken);
  for (const change of [
    { phone: "+79161234568" },
    { requestId: randomUUID() },
    { previousAttemptId: undefined },
    { captchaToken: "invalid" },
    { captchaToken: "{}" },
    {
      captchaToken: JSON.stringify({
        ...payload,
        solution: { ...payload.solution, derivedKey: "00" },
      }),
    },
    {
      captchaToken: JSON.stringify({
        ...payload,
        challenge: {
          ...challenge,
          parameters: { ...challenge.parameters, cost: 1 },
        },
      }),
    },
  ])
    await assert.rejects(
      verifyCaptcha("a", { ...send, ...change }, "mock"),
      /Проверка/
    );
  t.mock.method(Date, "now", () => challenge.parameters.expiresAt! * 1000 + 1);
  await assert.rejects(verifyCaptcha("a", send, "mock"), /Проверка/);
  delete process.env.ALTCHA_SECRET;
  assert.throws(() => issueCaptcha("a", input), /недоступен/);
  await assert.rejects(verifyCaptcha("a", send, "mock"), /недоступен/);
});

test("paid sends require a trusted IP and valid ALTCHA before contacting SMSPILOT", async (t) => {
  const before = process.env;
  process.env = {
    ...before,
    CUSTOMER_AUTH_PROVIDER: "smspilot",
    CUSTOMER_AUTH_SECRET: randomUUID(),
    ALTCHA_SECRET: randomUUID(),
    SMSPILOT_API_KEY: "fake",
    SMSPILOT_SENDER: "TEST",
  };
  t.after(() => {
    process.env = before;
  });
  const network = t.mock.method(globalThis, "fetch", async () => {
    throw new Error("unexpected request");
  });
  const input = {
    phone: "+79161234567",
    requestId: randomUUID(),
    captchaToken: "{}",
  };
  for (const ip of [null, "unknown", "fe80::1%12"]) {
    await assert.rejects(sendCode("a", input, ip), /адрес/);
  }
  await assert.rejects(sendCode("a", input, "127.0.0.1"), /Проверка/);
  assert.equal(network.mock.callCount(), 0);
});

test("SMSPILOT encodes FlashCall and SMS as POST", async (t) => {
  const before = process.env;
  process.env = {
    ...before,
    SMSPILOT_API_KEY: "fake",
    SMSPILOT_SENDER: "TEST",
  };
  t.after(() => {
    process.env = before;
  });
  const requests: URLSearchParams[] = [];
  t.mock.method(
    globalThis,
    "fetch",
    async (url: string, options: RequestInit) => {
      assert.equal(url, "https://smspilot.ru/api.php");
      assert.equal(options.method, "POST");
      requests.push(options.body as URLSearchParams);
      return Response.json({
        send: [{ server_id: 12, status: 0, phone: "79161234567" }],
        cost: "3.01",
      });
    }
  );
  const provider = smsPilot();
  const phone = "+79161234567";
  const flash = {
    phone,
    method: "FLASHCALL" as const,
    code: "0123",
  };
  const delivery = await provider.send(flash);
  assert.equal(delivery.status, "ACCEPTED");
  assert.equal(delivery.costKopecks, 301);
  assert.equal(
    (
      await provider.send({
        phone,
        method: "SMS",
        code: "012345",
      })
    ).status,
    "ACCEPTED"
  );
  assert.equal(requests.length, 2);
  assert.ok(requests.every((request) => !request.has("cost")));
  assert.equal(requests[0].get("from"), "FLASHCALL");
  assert.equal(requests[0].get("send"), "0123");
  assert.equal(requests[1].get("from"), "TEST");
  assert.equal(requests[1].get("send"), "Код подтверждения: 012345");
});
