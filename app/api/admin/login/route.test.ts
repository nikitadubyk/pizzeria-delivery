import assert from "node:assert/strict";
import { it } from "node:test";
import { POST } from "./route";
import { GET } from "../me/route";

it("rejects invalid login input and missing/malformed Bearer headers", async () => {
  const invalid = await POST(
    new Request("http://localhost/api/admin/login?slug=pizza-a", {
      method: "POST",
      body: JSON.stringify({ login: "invalid", password: "" }),
    })
  );
  assert.equal(invalid.status, 400);
  for (const authorization of ["", "Basic value", "Bearer "]) {
    const response = await GET(
      new Request("http://localhost/api/admin/me", {
        headers: {
          authorization,
          cookie: "pizzeria_restaurant_session=old-token",
        },
      })
    );
    assert.equal(response.status, 401);
  }
});

it("requires a valid restaurant slug in the login URL", async () => {
  for (const search of ["", "?slug=Bad_slug"]) {
    const response = await POST(
      new Request(`http://localhost/api/admin/login${search}`, {
        method: "POST",
        body: JSON.stringify({
          login: "owner@example.com",
          password: "password",
          slug: "pizza-a",
        }),
      })
    );
    assert.equal(response.status, 400);
  }
});
