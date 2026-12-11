import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { withRetry } from "./retry";

describe("withRetry", () => {
  const conflict = new Error("Write conflict");
  const options = {
    maxAttempts: 3,
    shouldRetry: (error: unknown) => error === conflict,
  };

  it("returns the result after a retryable failure", async () => {
    let attempts = 0;
    const result = await withRetry(async () => {
      attempts++;
      if (attempts === 1) throw conflict;
      return "saved";
    }, options);

    assert.equal(result, "saved");
    assert.equal(attempts, 2);
  });

  it("stops at the attempt limit and preserves the last error", async () => {
    let attempts = 0;
    const lastError = new Error("Last write conflict");

    await assert.rejects(
      withRetry(
        async () => {
          attempts++;
          if (attempts === 3) throw lastError;
          throw conflict;
        },
        { ...options, shouldRetry: () => true }
      ),
      (error) => error === lastError
    );
    assert.equal(attempts, 3);
  });

  it("propagates a non-retryable error on the first attempt", async () => {
    let attempts = 0;
    const error = new Error("Product missing");

    await assert.rejects(
      withRetry(async () => {
        attempts++;
        throw error;
      }, options),
      (failure) => failure === error
    );
    assert.equal(attempts, 1);
  });
});
