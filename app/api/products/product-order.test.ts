import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { ApiError, HttpStatus } from "@/app/api/common/api-response";
import { getProductMoveChanges } from "./product-order";

describe("product positions", () => {
  it("swaps only the adjacent products when positions are unique", () => {
    const positions = [
      { id: "a", sortOrder: 0 },
      { id: "b", sortOrder: 4 },
      { id: "c", sortOrder: 8 },
    ];

    assert.deepEqual(
      getProductMoveChanges(positions, "b", {
        direction: "down",
        neighborId: "c",
      }),
      [
        { id: "b", sortOrder: 8 },
        { id: "c", sortOrder: 4 },
      ]
    );
  });

  it("preserves the other products' relative order when positions are tied", () => {
    const positions = [
      { id: "a", sortOrder: 0 },
      { id: "b", sortOrder: 0 },
      { id: "c", sortOrder: 0 },
      { id: "d", sortOrder: 2 },
    ];

    assert.deepEqual(
      getProductMoveChanges(positions, "c", {
        direction: "up",
        neighborId: "b",
      }),
      [
        { id: "c", sortOrder: 1 },
        { id: "b", sortOrder: 2 },
        { id: "d", sortOrder: 3 },
      ]
    );
  });

  it("treats a repeated request as complete and rejects a stale neighbor", () => {
    const positions = [
      { id: "a", sortOrder: 0 },
      { id: "b", sortOrder: 1 },
    ];

    assert.deepEqual(
      getProductMoveChanges(positions, "a", {
        direction: "up",
        neighborId: "b",
      }),
      []
    );
    assert.throws(
      () =>
        getProductMoveChanges(positions, "a", {
          direction: "down",
          neighborId: "c",
        }),
      (error) =>
        error instanceof ApiError && error.status === HttpStatus.CONFLICT
    );
  });
});
