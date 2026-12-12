import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { cn } from "./class-names";

describe("cn typography", () => {
  it("keeps the font size when overriding the text color", () => {
    assert.equal(cn("text-text text-h5", "text-muted"), "text-h5 text-muted");
    assert.equal(
      cn("text-caption-strong", "text-danger"),
      "text-caption-strong text-danger"
    );
  });

  it("overrides sizes independently at each breakpoint", () => {
    assert.equal(
      cn(
        "text-primary text-body-sm sm:text-body",
        "text-label sm:text-label-lg"
      ),
      "text-primary text-label sm:text-label-lg"
    );
  });
});
