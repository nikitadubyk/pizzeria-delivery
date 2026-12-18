import assert from "node:assert/strict";
import { it } from "node:test";
import { EMPTY_CART } from "@/api-contracts/cart";
import { makeStore } from "../store";
import { cartApi } from "./cart.api";

it("sends only cart selections and uses the restaurant header on every mutation", async (t) => {
  const store = makeStore();
  const requests: Request[] = [];
  // Node requires an absolute URL for Request, browsers resolve it against the page.
  const BrowserRequest = class extends Request {
    constructor(url: string, init?: RequestInit) {
      super(new URL(url, "https://storefront.test"), init);
    }
  };
  t.mock.method(globalThis, "Request", BrowserRequest);
  t.mock.method(globalThis, "fetch", async (request: Request) => {
    requests.push(request);
    return Response.json(EMPTY_CART);
  });

  const { addItem, updateItem, removeItems, refresh } = cartApi.endpoints;
  const item = {
    productId: "pizza",
    variantId: "small",
    addonIds: ["cheese"],
    quantity: 1,
  };
  const cart = { slug: "pizza-house" };
  const update = { id: "line", addonIds: [] };
  const remove = { target: "line", id: "line" } as const;
  try {
    await store.dispatch(addItem.initiate({ ...cart, input: item })).unwrap();
    await store
      .dispatch(updateItem.initiate({ ...cart, input: update }))
      .unwrap();
    await store
      .dispatch(removeItems.initiate({ ...cart, input: remove }))
      .unwrap();
    await store.dispatch(refresh.initiate(cart)).unwrap();

    assert.deepEqual(
      await Promise.all(
        requests.map(async (request) => {
          assert.equal(request.headers.get("X-Restaurant-Slug"), cart.slug);
          assert.equal(request.credentials, "same-origin");
          return [request.method, request.url, await request.json()];
        })
      ),
      [
        ["POST", "https://storefront.test/api/cart", item],
        ["PATCH", "https://storefront.test/api/cart", update],
        ["DELETE", "https://storefront.test/api/cart", remove],
        ["POST", "https://storefront.test/api/cart/refresh", {}],
      ]
    );
  } finally {
    store.dispatch(cartApi.util.resetApiState());
  }
});
