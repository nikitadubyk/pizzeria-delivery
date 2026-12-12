import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createQueryUrl } from "./url-query";

describe("createQueryUrl", () => {
  it("encodes updated values and preserves unrelated query parameters", () => {
    assert.equal(
      createQueryUrl("/menu", "?search=pizza&categoryId=old", {
        categoryId: "food & drinks",
      }),
      "/menu?search=pizza&categoryId=food+%26+drinks"
    );
  });

  it("returns the bare pathname after removing the remaining parameters", () => {
    assert.equal(
      createQueryUrl("/menu", "?categoryId=pizza&search=cheese", {
        categoryId: null,
        search: null,
      }),
      "/menu"
    );
  });
});
