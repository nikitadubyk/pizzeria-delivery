import assert from "node:assert/strict";
import { it } from "node:test";

import { normalizeImageProgress } from "./progress";

it("keeps image transfer progress within zero and one hundred percent", () => {
  assert.equal(normalizeImageProgress(103), 100);
  assert.equal(normalizeImageProgress(83.6), 84);
  assert.equal(normalizeImageProgress(-1), 0);
  assert.equal(normalizeImageProgress(Number.NaN), 0);
});
