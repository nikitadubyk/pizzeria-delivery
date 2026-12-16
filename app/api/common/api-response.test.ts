import { apiHandler } from "./api-handler";
import { validateRequestBody } from "./validate-request";
import * as yup from "yup";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { ApiError, ApiResponse, HttpStatus } from "./api-response";

describe("ApiResponse", () => {
  it("preserves a machine-readable validation reason when supplied", async () => {
    const response = ApiResponse.fromError(
      new ApiError("Код истёк", HttpStatus.BAD_REQUEST, "CODE_EXPIRED"),
      "Ошибка"
    );
    assert.deepEqual(await response.json(), {
      error: "Код истёк",
      code: "CODE_EXPIRED",
    });
  });

  it("returns a successful JSON response", async () => {
    const response = ApiResponse.success({ result: "ok" });

    assert.equal(response.status, HttpStatus.OK);
    assert.deepEqual(await response.json(), { result: "ok" });
  });

  it("uses the status and message from ApiError", async () => {
    const response = ApiResponse.fromError(
      new ApiError("Доступ запрещён", HttpStatus.FORBIDDEN),
      "Неизвестная ошибка"
    );

    assert.equal(response.status, HttpStatus.FORBIDDEN);
    assert.deepEqual(await response.json(), { error: "Доступ запрещён" });
  });

  it("does not mistake an internal SyntaxError for a malformed request", async (t) => {
    const log = t.mock.method(console, "error", () => {});
    const response = await apiHandler(
      "Не удалось получить данные",
      async () => {
        throw new SyntaxError("internal detail");
      }
    )(new Request("http://localhost"));
    assert.equal(response.status, 500);
    assert.deepEqual(await response.json(), {
      error: "Не удалось получить данные",
    });
    assert.equal(log.mock.callCount(), 1);
  });

  it("returns a bad request for invalid JSON", async () => {
    const handle = apiHandler("Неизвестная ошибка", (request) =>
      validateRequestBody(request, yup.object())
    );
    const response = await handle(
      new Request("http://localhost", { method: "POST", body: "{" })
    );

    assert.equal(response.status, HttpStatus.BAD_REQUEST);
    assert.deepEqual(await response.json(), {
      error: "Некорректное тело запроса",
    });
  });
});
