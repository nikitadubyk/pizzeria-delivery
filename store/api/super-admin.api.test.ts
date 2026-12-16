import assert from "node:assert/strict";
import test from "node:test";
import { makeStore } from "@/store/store";
import { apiClient } from "./axios";
import { superAdminApi } from "./super-admin.api";

test("CSV export can be repeated with the same filters and keeps a single UTF-8 BOM", async (t) => {
  const store = makeStore();
  const adapter = apiClient.defaults.adapter;
  t.after(() => {
    apiClient.defaults.adapter = adapter;
    store.dispatch(superAdminApi.util.resetApiState());
  });
  const filters = { restaurantId: "pizza", month: "2026-12" };
  let calls = 0;
  apiClient.defaults.adapter = async (config) => {
    assert.equal(config.url, "/super-admin/verification-report/export");
    assert.equal(config.method, "get");
    assert.deepEqual(config.params, filters);
    calls++;
    return {
      config,
      status: 200,
      statusText: "OK",
      headers: {},
      data: calls === 1 ? "Итого;100" : "\uFEFFИтого;200",
    };
  };

  const request = store.dispatch(
    superAdminApi.endpoints.exportVerificationCosts.initiate(filters)
  );
  assert.equal(await request.unwrap(), "\uFEFFИтого;100");
  assert.equal(await request.refetch().unwrap(), "\uFEFFИтого;200");
  assert.equal(calls, 2);
});
