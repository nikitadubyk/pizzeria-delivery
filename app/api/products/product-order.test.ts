import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { ApiError, HttpStatus } from "@/app/api/common/api-response";
import { getProductMoveChanges } from "./product-order";

function move(
  positions: { id: string; sortOrder: number }[],
  id: string,
  input: Parameters<typeof getProductMoveChanges>[1]
) {
  const index = positions.findIndex((p) => p.id === id);
  return getProductMoveChanges(
    id,
    input,
    async (up, take) =>
      (up
        ? positions.slice(0, index).reverse()
        : positions.slice(index + 1)
      ).slice(0, take),
    async () => [...positions]
  );
}

describe("product positions", () => {
  it("moves only one product when there is space", async () => {
    const positions = [
      { id: "a", sortOrder: 0 },
      { id: "b", sortOrder: 4 },
      { id: "c", sortOrder: 8 },
    ];

    assert.deepEqual(
      await move(positions, "b", {
        direction: "down",
        neighborId: "c",
      }),
      [{ id: "b", sortOrder: 1008 }]
    );
  });

  it("preserves the other products' relative order when positions are tied", async () => {
    const positions = [
      { id: "a", sortOrder: 0 },
      { id: "b", sortOrder: 0 },
      { id: "c", sortOrder: 0 },
      { id: "d", sortOrder: 2 },
    ];

    assert.deepEqual(
      await move(positions, "c", {
        direction: "up",
        neighborId: "b",
      }),
      [
        { id: "a", sortOrder: 1000 },
        { id: "c", sortOrder: 2000 },
        { id: "b", sortOrder: 3000 },
        { id: "d", sortOrder: 4000 },
      ]
    );
  });

  it("does not load the category when a gap exists", async () => {
    const changes = await getProductMoveChanges(
      "p",
      { direction: "up", neighborId: "n" },
      async (up, take) => {
        assert.equal(up, true);
        assert.equal(take, 2);
        return [
          { id: "n", sortOrder: 20 },
          { id: "other", sortOrder: 10 },
        ];
      },
      async () => assert.fail("Unexpected category scan")
    );
    assert.deepEqual(changes, [{ id: "p", sortOrder: 15 }]);
  });
  it("uses the midpoint between two neighbors", async () => {
    const positions = [0, 5, 10].map((sortOrder, id) => ({
      sortOrder,
      id: String(id),
    }));
    assert.deepEqual(
      await move(positions, "2", {
        direction: "up",
        neighborId: "1",
      }),
      [{ id: "2", sortOrder: 2 }]
    );
  });
  it("treats a repeated request as complete and rejects a stale neighbor", async () => {
    const positions = [
      { id: "a", sortOrder: 0 },
      { id: "b", sortOrder: 1 },
    ];

    assert.deepEqual(
      await move(positions, "a", {
        direction: "up",
        neighborId: "b",
      }),
      []
    );
    await assert.rejects(
      move(positions, "a", {
        direction: "down",
        neighborId: "c",
      }),
      (error) =>
        error instanceof ApiError && error.status === HttpStatus.CONFLICT
    );
  });
});
