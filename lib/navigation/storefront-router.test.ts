import assert from "node:assert/strict";
import test from "node:test";
import { createStorefrontRouter } from "@/hooks/use-storefront-router";

test("the public homepage keeps its sections and only the header includes Home", (t) => {
  const next = { push: t.mock.fn(), replace: t.mock.fn(), back: t.mock.fn() };
  const router = createStorefrontRouter({ pathname: "/" }, next);
  const sections = [
    { href: "/#menu", label: "Меню" },
    { href: "/#promotions", label: "Акции" },
    { href: "/#contacts", label: "Контакты" },
  ];
  assert.deepEqual(router.topLinks("header"), [
    { href: "/", label: "Главная" },
    ...sections,
  ]);
  assert.deepEqual(router.topLinks("footer"), sections);
});

for (const prefix of ["/r/pizza", ""]) {
  test(`restaurant links under ${prefix || "/"} respect menu availability and page`, (t) => {
    const next = { push: t.mock.fn(), replace: t.mock.fn(), back: t.mock.fn() };
    const root = prefix || "/";
    const home = { href: root, label: "Главная" };
    for (const section of ["header", "footer"] as const) {
      for (const pathname of [root, prefix + "/product/margherita"]) {
        const router = createStorefrontRouter(
          { slug: "pizza", pathname },
          next
        );
        assert.deepEqual(router.topLinks(section), [
          home,
          { href: "#menu", label: "Меню" },
        ]);
        const inactive = createStorefrontRouter(
          { slug: "pizza", pathname, isActive: false },
          next
        );
        assert.deepEqual(inactive.topLinks(section), [home]);
      }
      for (const page of ["/profile", "/checkout"]) {
        const router = createStorefrontRouter(
          { slug: "pizza", pathname: prefix + page },
          next
        );
        assert.deepEqual(router.topLinks(section), [
          home,
          { href: root + "#menu", label: "Меню" },
        ]);
      }
    }
  });
}

test("only a visible matching restaurant segment becomes the storefront root", (t) => {
  const next = { push: t.mock.fn(), replace: t.mock.fn(), back: t.mock.fn() };
  const home = (pathname: string) =>
    createStorefrontRouter({ slug: "pizza", pathname }, next).href("home");

  assert.equal(home("/r/pizza/product/margherita"), "/r/pizza");
  assert.equal(home("/r/pizza/checkout"), "/r/pizza");
  assert.equal(home("/r/pizza-house"), "/");
  assert.equal(home("/"), "/");
  assert.equal(home("/product/margherita"), "/");
});

for (const [slug, prefix] of [
  ["pizzeria", "/r/pizzeria"],
  [undefined, ""],
] as const) {
  test(`storefront navigation under ${prefix || "/"}`, (t) => {
    const root = prefix || "/";
    const location = new URL(root + "?source=test#menu", "https://pizza.test");
    const menuUrl = location.href;
    const changeUrl = (state: unknown, _: string, path: string) => {
      history.state = state;
      location.href = new URL(path, location).href;
    };
    const history = {
      state: null as unknown,
      pushState: changeUrl,
      replaceState: changeUrl,
      back: t.mock.fn(),
    };
    const browser = { location, history };
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: browser,
    });
    t.after(() => {
      Reflect.deleteProperty(globalThis, "window");
    });

    const next = { push: t.mock.fn(), replace: t.mock.fn(), back: t.mock.fn() };
    const router = createStorefrontRouter(
      { slug, pathname: location.pathname },
      next
    );
    assert.equal(router.href("home"), root);
    assert.equal(router.href("profile"), prefix + "/profile");
    router.push("checkout");
    assert.deepEqual(next.push.mock.calls[0].arguments, [prefix + "/checkout"]);

    const product = { productSlug: "pizza/1" };
    router.push(product);
    assert.equal(location.pathname, prefix + "/product/pizza%2F1");
    assert.equal(location.search + location.hash, "?source=test#menu");
    router.back(product);
    assert.equal(history.back.mock.callCount(), 1);
    history.state = null;
    router.back(product);
    assert.equal(location.href, menuUrl);
    assert.equal(history.back.mock.callCount(), 1);

    router.back();
    assert.deepEqual(next.replace.mock.calls[0].arguments, [root]);
    const previous = { url: menuUrl };
    Object.assign(browser, {
      navigation: { currentEntry: { index: 1 }, entries: () => [previous] },
    });
    router.back();
    assert.equal(next.back.mock.callCount(), 1);
    previous.url = "https://pizza.test/r/other";
    router.back();
    previous.url = "https://other.test" + root;
    router.back();
    assert.equal(next.back.mock.callCount(), 1);
    assert.equal(next.replace.mock.callCount(), 3);
  });
}
