import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  formatKopecks,
  fromKopecks,
  normalizePriceInput,
  toKopecks,
} from "./money";

describe("money", () => {
  it("converts decimal amounts without losing a kopeck to floating point rounding", () => {
    assert.equal(toKopecks(1.005), 101);
    assert.equal(toKopecks(" 19,90 "), 1990);
    assert.equal(toKopecks("-.005"), -1);
    assert.equal(toKopecks("90071992547409.91"), Number.MAX_SAFE_INTEGER);
    assert.equal(toKopecks(1e-7), 0);
    assert.equal(toKopecks(fromKopecks(2_147_483_647)), 2_147_483_647);
  });

  it("rejects invalid amounts and results outside the safe integer range", () => {
    for (const input of ["", ".", "0x10", Infinity, Number.MAX_SAFE_INTEGER]) {
      assert.throws(() => toKopecks(input), RangeError);
    }
  });

  it("formats whole rubles and fractional prices consistently", () => {
    const format = (kopecks: number) =>
      formatKopecks(kopecks).replace(/\s/g, " ");
    assert.equal(format(0), "0 ₽");
    assert.equal(format(123_400), "1 234 ₽");
    assert.equal(format(123_450), "1 234,50 ₽");
    assert.equal(format(Number.MAX_SAFE_INTEGER), "90 071 992 547 409,91 ₽");
  });

  it("normalizes partially entered prices and limits input to two decimal places", () => {
    assert.equal(normalizePriceInput(""), "");
    assert.equal(normalizePriceInput("15,"), "15.");
    assert.equal(normalizePriceInput("15,05"), "15.05");
    assert.equal(normalizePriceInput("15,055"), null);
  });
});
