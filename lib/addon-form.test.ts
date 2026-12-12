import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { getAddonFormFields, getAddonSaveRequest } from "./addon-form";

const openedAddon = {
  id: "mozzarella",
  name: "Моцарелла",
  price: 12_900,
  isAvailable: true,
};
const openedValues = { ...openedAddon, price: 129 };

describe("add-on form metadata changes", () => {
  it("skips the metadata request when the owner only changes the photo", () => {
    const values = { ...openedValues, removeImageRevision: 7 };
    assert.equal(
      getAddonSaveRequest(getAddonFormFields(values), openedAddon),
      null
    );
  });

  it("keeps a concurrent stop-list change when only the price was edited", () => {
    const currentAddon = { ...openedAddon, isAvailable: false };
    const request = getAddonSaveRequest(
      getAddonFormFields({ ...openedValues, price: 149.5 }),
      openedAddon
    );
    assert.deepEqual(request, {
      addonId: openedAddon.id,
      data: { price: 14_950 },
    });
    assert.deepEqual(
      { ...currentAddon, ...request?.data },
      {
        ...currentAddon,
        price: 14_950,
        isAvailable: false,
      }
    );
  });

  it("includes the availability flag when the owner changes it", () => {
    const fields = getAddonFormFields({ ...openedValues, isAvailable: false });
    assert.deepEqual(getAddonSaveRequest(fields, openedAddon), {
      addonId: openedAddon.id,
      data: { isAvailable: false },
    });
  });

  it("sends the complete metadata for a new add-on", () => {
    const fields = getAddonFormFields({ ...openedValues, name: " Моцарелла " });
    assert.deepEqual(getAddonSaveRequest(fields, null), {
      data: { name: "Моцарелла", price: 12_900, isAvailable: true },
    });
  });
});
