import { randomUUID, timingSafeEqual } from "node:crypto";
import dayjs, { type Dayjs } from "dayjs";
import type {
  CaptchaRequest,
  CustomerIdentity,
  VerificationErrorCode,
} from "@/api-contracts/customer-auth";
import { Prisma } from "@/app/generated/prisma/client";
import { getRestaurantDb, type RestaurantDb } from "@/lib/prisma";
import { claimGuestCart } from "../cart/cart.repository";
import { ApiError, HttpStatus } from "../common/api-response";
import {
  type AttemptScope,
  hourlyUsage,
  lockActiveRestaurant,
  lockSendAttempts,
} from "./auth.sql";
import { maxGuesses, steps, ttlSeconds, type AuthConfig } from "./config";
import { digest, enforceLimits, nextStep } from "./policy";
import { uncertain, type Delivery } from "./provider";
import {
  createCustomerSession,
  type SessionRecord,
} from "./session.repository";

function findVerification(
  tx: Pick<RestaurantDb, "phoneVerification">,
  { restaurantId, provider, phoneHash }: AttemptScope,
  { phone, requestId }: CaptchaRequest
) {
  const where = { restaurantId_phone: { restaurantId, phone } };
  return tx.phoneVerification.findUnique({
    where,
    select: {
      id: true,
      currentAttemptId: true,
      step: true,
      expiresAt: true,
      codeHash: true,
      remaining: true,
      attempts: {
        where: {
          requestId,
          provider,
          phoneHash,
        },
        select: { id: true, method: true, status: true },
      },
      retryAt: true,
      verifiedAt: true,
    },
  });
}

type Verification = Awaited<ReturnType<typeof findVerification>>;

function getReplay(current: Verification, now: Dayjs) {
  if (!current || current.verifiedAt || !now.isBefore(current.expiresAt))
    return null;

  if (!current.codeHash && current.remaining > 0) {
    throw new ApiError(
      "Отправка ещё выполняется. Повторите запрос позже",
      HttpStatus.TOO_MANY_REQUESTS
    );
  }
  const [attempt] = current.attempts;
  if (
    !attempt ||
    current.currentAttemptId !== attempt.id ||
    attempt.status === "PENDING"
  )
    return null;
  if (attempt.status === "ACCEPTED" && !current.remaining)
    throw new ApiError(
      "Попытки закончились. Запросите новый код",
      HttpStatus.CONFLICT
    );

  return {
    attemptId: attempt.id,
    method: attempt.method,
    step: current.step,
    retryAt: current.retryAt,
    expiresAt: current.expiresAt,
    replay: attempt.status,
  };
}

async function saveVerification(
  tx: Pick<RestaurantDb, "phoneVerification">,
  current: Verification,
  { restaurantId, phone, ...state }: Prisma.PhoneVerificationCreateManyInput
): Promise<string> {
  if (!current) {
    const { id } = await tx.phoneVerification.create({
      data: { restaurantId, phone, ...state },
      select: { id: true },
    });
    return id;
  }

  // Verification can finish concurrently with a resend.
  const { id, currentAttemptId, verifiedAt } = current;
  const { count } = await tx.phoneVerification.updateMany({
    where: { id, currentAttemptId, verifiedAt },
    data: state,
  });
  if (!count) throw new ApiError("Вход уже завершён", HttpStatus.CONFLICT);
  return id;
}

export async function reserveAttempt(
  restaurantId: string,
  input: CaptchaRequest,
  ip: string,
  config: AuthConfig
) {
  const db = getRestaurantDb(restaurantId);
  const scope = {
    restaurantId,
    provider: config.provider,
    phoneHash: digest(config, "phone", input.phone),
    ipHash: digest(config, "ip", ip),
  };
  return db.$transaction(async (tx) => {
    await lockSendAttempts(tx);
    await lockActiveRestaurant(tx, restaurantId);
    const now = dayjs();
    const current = await findVerification(tx, scope, input);
    const replay = getReplay(current, now);
    if (replay) return replay;

    const step = nextStep(current, input.previousAttemptId, now);
    const { method, delaySeconds } = steps[step];
    const usage = await hourlyUsage(
      tx,
      scope,
      now.subtract(1, "hour").toDate()
    );
    enforceLimits(usage);
    const attemptId = randomUUID();
    const retryAt = now.add(delaySeconds, "second").toDate();
    const expiresAt = now.add(ttlSeconds, "second").toDate();
    const verificationId = await saveVerification(tx, current, {
      restaurantId,
      phone: input.phone,
      currentAttemptId: attemptId,
      step,
      codeHash: null,
      remaining: maxGuesses,
      verifiedAt: null,
      retryAt,
      expiresAt,
    });
    const inserted = await tx.verificationAttempt.createMany({
      skipDuplicates: true,
      data: {
        ...scope,
        id: attemptId,
        verificationId,
        method,
        requestId: input.requestId,
        createdAt: now.toDate(),
      },
    });
    // Roll back the challenge rotation as well if a request is replayed.
    if (!inserted.count)
      throw new ApiError("Запрос уже обработан", HttpStatus.CONFLICT);
    return { attemptId, step, method, replay: null, retryAt, expiresAt };
  });
}

function recordDelivery(
  db: RestaurantDb,
  attemptId: string,
  codeHash: string,
  outcome: Delivery
) {
  return db.$transaction(async (tx) => {
    const [attempt] = await tx.verificationAttempt.updateManyAndReturn({
      where: { id: attemptId, status: "PENDING" },
      data: {
        ...outcome,
        billableKopecks: outcome.costKopecks ?? 0,
      },
      select: {
        method: true,
        provider: true,
        failureReason: true,
        providerErrorCode: true,
        httpStatus: true,
        durationMs: true,
      },
    });
    if (!attempt)
      throw new ApiError("Операция уже завершена", HttpStatus.CONFLICT);
    // A delayed provider response may settle its own ledger row, never a newer challenge.
    const { count } = await tx.phoneVerification.updateMany({
      where: {
        currentAttemptId: attemptId,
        verifiedAt: null,
        expiresAt: { gt: dayjs().toDate() },
      },
      data:
        outcome.status === "ACCEPTED"
          ? { codeHash }
          : { remaining: 0, codeHash: null },
    });
    return { attempt, status: outcome.status, current: count > 0 };
  });
}

export async function finishAttempt(
  restaurantId: string,
  attemptId: string,
  delivery: Delivery,
  codeHash: string
): Promise<Delivery["status"]> {
  const db = getRestaurantDb(restaurantId);
  let result;
  try {
    result = await recordDelivery(db, attemptId, codeHash, delivery);
  } catch (error) {
    // The provider account is shared. A duplicate operation ID is not a second bill.
    if (
      !(error instanceof Prisma.PrismaClientKnownRequestError) ||
      error.code !== "P2002"
    )
      throw error;
    result = await recordDelivery(db, attemptId, codeHash, {
      ...delivery,
      ...uncertain("DUPLICATE_OPERATION"),
    });
  }
  if (result.status !== "ACCEPTED") {
    console.warn("customer-auth.delivery", {
      restaurantId,
      attemptId,
      status: result.status,
      ...result.attempt,
    });
  }
  if (!result.current)
    throw new ApiError("Код уже недействителен", HttpStatus.CONFLICT);
  return result.status;
}

const verificationError = (code: VerificationErrorCode, message: string) =>
  new ApiError(message, HttpStatus.BAD_REQUEST, code);

export async function consumeCode({
  restaurantId,
  attemptId,
  codeHash,
  session,
  guestTokenHash,
}: {
  restaurantId: string;
  attemptId: string;
  codeHash: string;
  session: SessionRecord;
  guestTokenHash?: string | null;
}): Promise<CustomerIdentity> {
  const db = getRestaurantDb(restaurantId);
  const result = await db.$transaction(async (tx) => {
    // The conditional decrement locks this challenge. A wrong guess must commit.
    await lockActiveRestaurant(tx, restaurantId);
    const now = dayjs().toDate();
    const [challenge] = await tx.phoneVerification.updateManyAndReturn({
      where: {
        currentAttemptId: attemptId,
        remaining: { gt: 0 },
        verifiedAt: null,
        codeHash: { not: null },
        expiresAt: { gt: now },
      },
      data: { remaining: { decrement: 1 } },
      select: { phone: true, codeHash: true, remaining: true },
    });
    if (!challenge?.codeHash)
      return verificationError(
        "CODE_EXPIRED",
        "Код истёк или больше не действует. Запросите новый"
      );
    if (
      !timingSafeEqual(Buffer.from(challenge.codeHash), Buffer.from(codeHash))
    ) {
      return challenge.remaining
        ? verificationError(
            "CODE_INVALID",
            "Неверный код. Осталось попыток — " + challenge.remaining
          )
        : verificationError(
            "ATTEMPTS_EXHAUSTED",
            "Попытки закончились. Запросите новый код"
          );
    }
    await tx.phoneVerification.update({
      where: { currentAttemptId: attemptId },
      data: { codeHash: null, verifiedAt: now },
      select: { id: true },
    });
    const customer = await createCustomerSession(
      tx,
      restaurantId,
      challenge.phone,
      now,
      session
    );
    if (!customer)
      return verificationError("CUSTOMER_DISABLED", "Вход недоступен");
    if (guestTokenHash)
      await claimGuestCart(tx, restaurantId, guestTokenHash, customer.id);
    return customer;
  });
  if (result instanceof ApiError) throw result;
  return result;
}
