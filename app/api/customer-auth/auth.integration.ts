// Run with npm run test:customer-auth against a migrated local PostgreSQL database.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import dayjs from "dayjs";
import nextHeaders from "next/headers";
import { RESTAURANT_SLUG_HEADER } from "@/api-contracts/restaurants";
import { solveCaptcha } from "@/components/customer-auth/solve-captcha";
import { cleanupCustomerSessions } from "@/lib/auth/customer-session-cleanup";
import { getRestaurantDb, systemDb } from "@/lib/prisma";
import { withRepositoryErrors } from "../common/repository-errors";
import { verificationReport } from "../super-admin/verification-report/report.repository";
import { finishAttempt, reserveAttempt } from "./auth.repository";
import { sendCode, verifyCode } from "./auth.service";
import { issueCaptcha } from "./captcha";
import { authConfig } from "./config";
import { digest } from "./policy";
import { mockProvider, uncertain as uncertainDelivery } from "./provider";
import { sessionRestaurantId } from "./request";
import { storefrontSession } from "./session";
import { DELETE as logoutRequest, POST as renewRequest } from "./session/route";
import { findSessionExpiry, revokeSession } from "./session.repository";
import { parseDelivery } from "./smspilot";

test("PostgreSQL: concurrent sends, OTP lifecycle, sessions, tenant isolation and costs", async (t) => {
  const url = new URL(process.env.DATABASE_URL!);
  assert.ok(
    ["localhost", "127.0.0.1"].includes(url.hostname) &&
      url.pathname === "/pizzeria_delivery"
  );
  assert.notEqual(process.env.NODE_ENV, "production");
  process.env.CUSTOMER_AUTH_PROVIDER = "mock";
  process.env.CUSTOMER_SESSION_DAYS = "90";
  process.env.CUSTOMER_AUTH_SECRET = randomUUID();
  process.env.ALTCHA_SECRET = randomUUID();
  const epoch = dayjs(0).toDate();
  const ids: string[] = [];
  const slugs: string[] = [];
  t.after(async () => {
    await systemDb.verificationAttempt.deleteMany({
      where: { restaurantId: { in: ids } },
    });
    await systemDb.restaurant.deleteMany({ where: { id: { in: ids } } });
    await systemDb.$disconnect();
  });
  for (let i = 0; i < 2; i++) {
    const r = await systemDb.restaurant.create({
      data: { name: "Auth test", slug: "auth-" + randomUUID() },
      select: { id: true, slug: true },
    });
    ids.push(r.id);
    slugs.push(r.slug);
  }
  const [a, b] = ids;
  const sessionRequest = (
    method: "POST" | "DELETE",
    origin = "http://localhost"
  ) =>
    new Request("http://localhost/api/customer-auth/session?slug=" + slugs[1], {
      method,
      headers: {
        host: "localhost",
        origin,
        [RESTAURANT_SLUG_HEADER]: slugs[0],
      },
    });
  assert.equal(await sessionRestaurantId(sessionRequest("POST")), a);
  const db = getRestaurantDb(a);
  const phone = "+79161234567";
  const config = authConfig();
  const solve = async (
    tenant: string,
    phone: string,
    previousAttemptId?: string
  ) => {
    const input = { phone, previousAttemptId, requestId: randomUUID() };
    const captchaToken = await solveCaptcha(await issueCaptcha(tenant, input));
    return { ...input, captchaToken };
  };
  const send = async (
    tenant: string,
    previousAttemptId?: string,
    number = phone
  ) =>
    sendCode(
      tenant,
      await solve(tenant, number, previousAttemptId),
      "127.0.0.1"
    );
  const unlock = (number = phone, tenant = a) =>
    getRestaurantDb(tenant).phoneVerification.updateMany({
      where: { phone: number },
      data: { retryAt: epoch },
    });
  const dispatch = t.mock.method(mockProvider, "send");
  const initial = await solve(a, phone);
  const repeat = () => sendCode(a, initial, "127.0.0.1");
  await assert.rejects(sendCode(b, initial, "127.0.0.1"), /Проверка/);
  await assert.rejects(
    sendCode(a, { ...initial, requestId: randomUUID() }, "127.0.0.1"),
    /Проверка/
  );
  assert.equal(dispatch.mock.callCount(), 0);
  assert.equal(await db.verificationAttempt.count(), 0);
  const race = await Promise.allSettled([repeat(), repeat(), repeat()]);
  const winners = race.filter((r) => r.status === "fulfilled");
  if (!winners.length) throw (race[0] as PromiseRejectedResult).reason;
  assert.ok(winners.length >= 1);
  const first = winners[0].value;
  assert.equal(first.mockCode?.length, 4);
  assert.ok(first.retryAfterSeconds > 0 && first.retryAfterSeconds <= 60);
  assert.equal(await db.verificationAttempt.count(), 1);
  const verify = (tenant: string, c: typeof first) =>
    verifyCode(tenant, { attemptId: c.attemptId, code: c.mockCode! });
  await assert.rejects(verify(b, first));
  await unlock();
  const recovered = await repeat();
  assert.equal(recovered.attemptId, first.attemptId);
  assert.equal(recovered.mockCode, first.mockCode);
  assert.equal(dispatch.mock.callCount(), 1);
  assert.equal(await db.verificationAttempt.count(), 1);
  await assert.rejects(send(b, first.attemptId));
  await assert.rejects(
    verifyCode(a, { attemptId: first.attemptId, code: "123456" })
  );
  const resends = await Promise.allSettled([
    send(a, first.attemptId),
    send(a, first.attemptId),
  ]);
  const accepted = resends.filter((r) => r.status === "fulfilled");
  assert.equal(accepted.length, 1);
  assert.equal(dispatch.mock.callCount(), 2);
  const second = accepted[0].value;
  assert.equal(second.method, "FLASHCALL");
  await assert.rejects(verify(a, first));
  const wrong = second.mockCode === "0000" ? "0001" : "0000";
  const failures = await Promise.allSettled(
    Array.from({ length: 5 }, () =>
      verifyCode(a, { attemptId: second.attemptId, code: wrong })
    )
  );
  assert.ok(failures.every((r) => r.status === "rejected"));
  const reasons = failures.map((r) => r.reason.code);
  assert.equal(reasons.filter((code) => code === "CODE_INVALID").length, 2);
  assert.equal(
    reasons.filter((code) => code === "ATTEMPTS_EXHAUSTED").length,
    1
  );
  assert.equal(reasons.filter((code) => code === "CODE_EXPIRED").length, 2);
  assert.equal((await db.phoneVerification.findFirstOrThrow()).remaining, 0);
  await assert.rejects(verify(a, second));
  await unlock();
  // A reloaded form no longer has the previous attempt id.
  const sms = await send(a);
  assert.equal(sms.method, "SMS");
  assert.equal(sms.mockCode?.length, 6);
  const logins = await Promise.allSettled([verify(a, sms), verify(a, sms)]);
  const success = logins.filter((r) => r.status === "fulfilled");
  if (!success.length) throw (logins[0] as PromiseRejectedResult).reason;
  assert.equal(success.length, 1);
  const {
    customer,
    session: { token, maxAge },
  } = success[0].value;
  assert.equal(maxAge, config.sessionSeconds);
  assert.equal(await db.customerSession.count(), 1);
  const hash = digest(config, "session", token);
  const session = await findSessionExpiry(a, hash);
  assert.ok(session);
  assert.equal(await findSessionExpiry(b, hash), null);
  assert.equal(await findSessionExpiry(a, token), null);
  await revokeSession(b, hash);
  assert.deepEqual(await findSessionExpiry(a, hash), session);
  await t.test(
    "only one active tab renews the session and cookie after 24 hours",
    async (t) => {
      const day = 86_400_000;
      t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
      const name = "customer-" + a;
      const set = t.mock.fn();
      t.mock.method(nextHeaders, "cookies", async () => ({
        // Even if the same token is presented to a different tenant, it cannot renew there.
        get: () => ({ value: token }),
        set,
      }));
      const renew = async () => {
        const response = await renewRequest(sessionRequest("POST"));
        assert.equal(response.status, 200);
        return response.json();
      };
      const expiry = async () => {
        const { expiresAt } = await db.customerSession.findFirstOrThrow({
          where: { tokenHash: hash },
          select: { expiresAt: true },
        });
        return expiresAt.getTime();
      };
      const initial = session.expiresAt.getTime();
      const due = initial - maxAge * 1000 + day;
      t.mock.timers.setTime(due - 1);
      assert.deepEqual(await renew(), { renewAfterMs: 1 });
      assert.equal(await expiry(), initial);
      t.mock.timers.setTime(due);
      assert.deepEqual(await storefrontSession(a), { renewAfterMs: 0 });
      assert.equal(await expiry(), initial);
      assert.equal(set.mock.callCount(), 0);
      const results = await Promise.all([renew(), renew(), renew()]);
      for (const result of results)
        assert.deepEqual(result, { renewAfterMs: day });
      assert.equal(await expiry(), initial + day);
      assert.equal(set.mock.callCount(), 1);
      const cookieOptions = {
        httpOnly: true,
        secure: false,
        sameSite: "lax",
        path: "/",
      };
      assert.deepEqual(set.mock.calls[0].arguments, [
        name,
        token,
        { ...cookieOptions, maxAge },
      ]);
      t.mock.timers.setTime(due + day);
      assert.equal(await storefrontSession(b, { renew: true }), null);
      await db.customer.update({
        where: { id: customer.id },
        data: { isActive: false },
      });
      assert.equal(await renew(), null);
      await db.customer.update({
        where: { id: customer.id },
        data: { isActive: true },
      });
      await db.restaurant.update({
        where: { id: a },
        data: { status: "SUSPENDED" },
      });
      assert.equal(await storefrontSession(a, { renew: true }), null);
      await db.restaurant.update({
        where: { id: a },
        data: { status: "ACTIVE" },
      });
      t.mock.timers.setTime(initial + day);
      assert.equal(await renew(), null);
      t.mock.timers.setTime(due + day);
      const logout = await logoutRequest(sessionRequest("DELETE"));
      assert.equal(logout.status, 200);
      assert.equal(set.mock.callCount(), 2);
      assert.deepEqual(set.mock.calls[1].arguments, [
        name,
        "",
        { ...cookieOptions, maxAge: 0 },
      ]);
      assert.equal(await renew(), null);
      assert.equal(await expiry(), initial + day);
      assert.equal(set.mock.callCount(), 2);
    }
  );
  assert.equal(await findSessionExpiry(a, hash), null);
  const other = await verify(b, await send(b));
  assert.notEqual(other.customer.id, customer.id);
  await unlock();
  const login = await verify(a, await send(a));
  assert.equal(login.customer.id, customer.id);
  await db.customerSession.updateMany({ data: { expiresAt: epoch } });
  assert.equal(
    await findSessionExpiry(a, digest(config, "session", login.session.token)),
    null
  );
  await unlock();
  const stale = await send(a);
  await db.phoneVerification.updateMany({ data: { expiresAt: epoch } });
  await assert.rejects(verify(a, stale), { code: "CODE_EXPIRED" });
  await unlock();
  await assert.rejects(
    reserveAttempt(a, { phone, requestId: randomUUID() }, "127.0.0.1", config),
    /лимит/
  );
  const pendingPhone = "+79161234568";
  const requestId = randomUUID();
  const attempt = await reserveAttempt(
    a,
    { phone: pendingPhone, requestId },
    "127.0.0.1",
    config
  );
  await unlock(pendingPhone);
  await assert.rejects(
    reserveAttempt(
      a,
      { phone: pendingPhone, requestId: randomUUID() },
      "127.0.0.1",
      config
    ),
    /выполняется/
  );
  await finishAttempt(
    a,
    attempt.attemptId,
    { operationId: randomUUID(), status: "ACCEPTED", costKopecks: 309 },
    "x".repeat(64)
  );
  await unlock(pendingPhone);
  await assert.rejects(
    reserveAttempt(
      a,
      { phone: "+79161234569", requestId },
      "127.0.0.1",
      config
    ),
    /уже обработан/
  );
  assert.equal(
    (
      await db.phoneVerification.findFirstOrThrow({
        where: { phone: pendingPhone },
      })
    ).currentAttemptId,
    attempt.attemptId
  );
  const report = await verificationReport(
    systemDb,
    a,
    epoch,
    dayjs().add(1, "second").toDate()
  );
  assert.equal(
    report.reduce((sum, row) => sum + row.count, 0),
    6
  );
  assert.equal(
    report.reduce((sum, row) => sum + row.billableKopecks, 0),
    309
  );
  assert.equal(
    report.reduce((sum, row) => sum + (row.costKopecks ?? 0), 0),
    309
  );
  assert.deepEqual(
    await verificationReport(systemDb, b, epoch, dayjs(1).toDate()),
    []
  );

  // One old send leaves the rolling hour. Two tenants compete for the last slot.
  await db.verificationAttempt.update({
    where: { id: first.attemptId },
    data: { createdAt: dayjs().subtract(61, "minute").toDate() },
  });
  await unlock(phone, b);
  const raceForPhone = await Promise.allSettled(
    ids.map((id) =>
      reserveAttempt(
        id,
        { phone, requestId: randomUUID() },
        "127.0.0.1",
        config
      )
    )
  );
  const winner = raceForPhone.findIndex((r) => r.status === "fulfilled");
  const reservation = raceForPhone[winner];
  assert.ok(reservation?.status === "fulfilled");
  const blocked = raceForPhone[1 - winner];
  assert.ok(blocked.status === "rejected");
  assert.match(blocked.reason.message, /лимит/);
  await finishAttempt(
    ids[winner],
    reservation.value.attemptId,
    uncertainDelivery("NETWORK_ERROR"),
    "x".repeat(64)
  );
  const rows = await verificationReport(
    systemDb,
    ids[winner],
    epoch,
    dayjs().add(1, "second").toDate()
  );
  const unknown = rows.find((row) => row.status === "UNKNOWN");
  assert.ok(unknown);
  assert.equal(unknown.costKopecks, null);
  assert.equal(unknown.billableKopecks, 0);
  assert.equal(unknown.count, 1);

  const extraPhone = "+79161234569";
  const sendExtra = () => send(a, undefined, extraPhone);
  const beforeSuspension = await sendExtra();
  await db.restaurant.update({
    where: { id: a },
    data: { status: "SUSPENDED" },
  });
  await assert.rejects(sessionRestaurantId(sessionRequest("POST")), /Ресторан/);
  assert.equal(await sessionRestaurantId(sessionRequest("DELETE")), a);
  assert.throws(
    () =>
      sessionRestaurantId(sessionRequest("DELETE", "https://other.example")),
    /Недопустимый/
  );
  await assert.rejects(verify(a, beforeSuspension), /Ресторан/);
  await assert.rejects(sendExtra(), /Ресторан/);
  await db.restaurant.update({ where: { id: a }, data: { status: "ACTIVE" } });

  const beforeBlock = await verify(a, beforeSuspension);
  await db.customer.update({
    where: { id: beforeBlock.customer.id },
    data: { isActive: false },
  });
  assert.equal(
    await findSessionExpiry(
      a,
      digest(config, "session", beforeBlock.session.token)
    ),
    null
  );
  await db.phoneVerification.updateMany({
    where: { phone: extraPhone },
    data: { retryAt: epoch },
  });
  const denied = await sendExtra();
  await assert.rejects(verify(a, denied), { code: "CUSTOMER_DISABLED" });
  await db.customer.update({
    where: { id: beforeBlock.customer.id },
    data: { isActive: true },
  });
  await assert.rejects(verify(a, denied), /не действует/);

  const latePhone = "+79161234571";
  const late = await reserveAttempt(
    a,
    { phone: latePhone, requestId: randomUUID() },
    "127.0.0.1",
    config
  );
  await db.phoneVerification.updateMany({
    where: { phone: latePhone },
    data: { expiresAt: epoch, retryAt: epoch },
  });
  const newer = await send(a, undefined, latePhone);
  const delivered = {
    operationId: randomUUID(),
    status: "ACCEPTED" as const,
    costKopecks: 203,
  };
  await assert.rejects(
    finishAttempt(a, late.attemptId, delivered, "x".repeat(64)),
    /недействителен/
  );
  await assert.rejects(
    finishAttempt(a, late.attemptId, delivered, "x".repeat(64)),
    /завершена/
  );
  assert.equal(
    (
      await db.verificationAttempt.findFirstOrThrow({
        where: { id: late.attemptId },
      })
    ).billableKopecks,
    203
  );
  assert.equal((await verify(a, newer)).customer.phone, latePhone);

  const timeoutInput = await solve(a, "+79161234572");
  const timeout = () => sendCode(a, timeoutInput, "127.0.0.1");
  const before = dispatch.mock.callCount();
  dispatch.mock.mockImplementationOnce(async () => {
    throw new Error("timeout");
  });
  const uncertain = await timeout();
  assert.equal(uncertain.canVerify, false);
  assert.equal(uncertain.mockCode, undefined);
  assert.equal((await timeout()).attemptId, uncertain.attemptId);
  assert.equal(dispatch.mock.callCount(), before + 1);

  await t.test(
    "a conflicting provider result cannot activate or bill a code",
    async (t) => {
      t.mock.method(console, "warn", () => {});
      dispatch.mock.mockImplementationOnce(async () =>
        parseDelivery({
          send: [{ server_id: "22", status: "0", error: 212, price: "1.09" }],
        })
      );
      const challenge = await send(a, undefined, "+79161234578");
      assert.equal(challenge.canVerify, false);
      assert.equal(challenge.mockCode, undefined);
      const row = await db.verificationAttempt.findUniqueOrThrow({
        where: { id: challenge.attemptId },
        select: {
          status: true,
          failureReason: true,
          providerErrorCode: true,
          costKopecks: true,
          billableKopecks: true,
          verification: { select: { remaining: true, codeHash: true } },
        },
      });
      assert.deepEqual(row, {
        status: "UNKNOWN",
        failureReason: "CONFLICTING_RESPONSE",
        providerErrorCode: 212,
        costKopecks: null,
        billableKopecks: 0,
        verification: { remaining: 0, codeHash: null },
      });
    }
  );

  const sameOperation = randomUUID();
  const paid = { ...config, provider: "operation-test-" + randomUUID() };
  const pair = await Promise.all(
    ids.map(async (id) => {
      const x = await reserveAttempt(
        id,
        { phone: "+79161234570", requestId: randomUUID() },
        "127.0.0.1",
        paid
      );
      return finishAttempt(
        id,
        x.attemptId,
        { operationId: sameOperation, status: "ACCEPTED", costKopecks: 405 },
        "x".repeat(64)
      );
    })
  );
  assert.equal(pair.filter((status) => status === "ACCEPTED").length, 1);
  const total = await systemDb.verificationAttempt.aggregate({
    where: { restaurantId: { in: ids }, provider: paid.provider },
    _sum: { billableKopecks: true },
  });
  assert.equal(total._sum.billableKopecks, 405);
  assert.equal(
    await systemDb.verificationAttempt.count({
      where: {
        restaurantId: { in: ids },
        provider: paid.provider,
        status: "UNKNOWN",
        failureReason: "DUPLICATE_OPERATION",
      },
    }),
    1
  );

  await t.test(
    "failed SMSPILOT dispatch records and logs safe diagnostics once",
    async (t) => {
      const before = process.env;
      process.env = {
        ...before,
        CUSTOMER_AUTH_PROVIDER: "smspilot",
        SMSPILOT_API_KEY: "test-only",
        SMSPILOT_SENDER: "TEST",
      };
      t.after(() => {
        process.env = before;
      });
      const warn = t.mock.method(console, "warn", () => {});
      const network = t.mock.method(globalThis, "fetch", async () =>
        Response.json(
          { error: { code: "111", description: phone + " 4321 test-only" } },
          { status: 503 }
        )
      );
      const request = await solve(a, "+79161234577");
      const send = () => sendCode(a, request, "192.0.2.1");
      const challenge = await send();
      assert.equal(challenge.canVerify, false);
      assert.equal((await send()).attemptId, challenge.attemptId);
      assert.equal(network.mock.callCount(), 1);
      const attempt = await db.verificationAttempt.findUniqueOrThrow({
        where: { id: challenge.attemptId },
        select: {
          failureReason: true,
          httpStatus: true,
          providerErrorCode: true,
          durationMs: true,
          billableKopecks: true,
        },
      });
      assert.ok(attempt.durationMs !== null && attempt.durationMs >= 0);
      const diagnostics = {
        failureReason: "HTTP_ERROR",
        httpStatus: 503,
        providerErrorCode: 111,
        durationMs: attempt.durationMs,
      };
      assert.deepEqual(attempt, { ...diagnostics, billableKopecks: 0 });
      assert.equal(warn.mock.callCount(), 1);
      assert.deepEqual(warn.mock.calls[0].arguments, [
        "customer-auth.delivery",
        {
          restaurantId: a,
          attemptId: challenge.attemptId,
          method: "FLASHCALL",
          provider: "smspilot",
          status: "UNKNOWN",
          ...diagnostics,
        },
      ]);
      assert.doesNotMatch(
        JSON.stringify(challenge),
        /HTTP_ERROR|test-only|providerErrorCode|failureReason|httpStatus|durationMs/
      );
    }
  );

  await t.test(
    "database rejects inconsistent charges and protects the ledger",
    async () => {
      for (const data of [
        { costKopecks: -1 },
        { billableKopecks: -1 },
        { costKopecks: null },
        { operationId: null },
        { status: "REJECTED" as const, costKopecks: 0, billableKopecks: 1 },
        { status: "UNKNOWN" as const, costKopecks: null, billableKopecks: 1 },
      ]) {
        await assert.rejects(
          db.verificationAttempt.update({
            where: { id: attempt.attemptId },
            data,
          }),
          /VerificationAttempt_amounts_check/
        );
      }
      await assert.rejects(
        withRepositoryErrors("restaurant", () =>
          systemDb.restaurant.delete({ where: { id: a } })
        ),
        { status: 409, message: /архив/ }
      );
      await assert.rejects(db.phoneVerification.deleteMany(), {
        code: "P2003",
      });
    }
  );

  await t.test(
    "weekly cleanup removes only sessions expired or revoked by the cutoff",
    async () => {
      const otherDb = getRestaurantDb(b);
      await otherDb.customerSession.updateMany({ data: { revokedAt: epoch } });
      const otherSessions = await otherDb.customerSession.count();
      assert.ok(otherSessions > 0);
      const ledger = await db.verificationAttempt.count();
      const challenges = await db.phoneVerification.count();

      const cutoff = new Date("2026-01-05T03:00:00Z");
      const after = new Date(cutoff.getTime() + 1);
      const future = new Date("2026-01-19T03:00:00Z");
      const session = (expiresAt: Date, revokedAt: Date | null = null) => ({
        restaurantId: a,
        customerId: customer.id,
        tokenHash: randomUUID(),
        expiresAt,
        revokedAt,
      });

      await db.customerSession.deleteMany();
      await db.customerSession.createMany({
        data: [
          ...Array.from({ length: 501 }, () => session(cutoff)),
          session(future, cutoff),
          session(after),
          session(future, after),
          session(future),
        ],
      });

      assert.equal(await cleanupCustomerSessions({ date: cutoff }, a), 502);
      assert.equal(await cleanupCustomerSessions({ date: cutoff }, a), 0);
      assert.equal(await db.customerSession.count(), 3);
      assert.equal(await cleanupCustomerSessions({ date: after }, a), 2);
      assert.equal(await db.customerSession.count(), 1);
      assert.equal(await otherDb.customerSession.count(), otherSessions);
      assert.equal(await db.verificationAttempt.count(), ledger);
      assert.equal(await db.phoneVerification.count(), challenges);
    }
  );
});
