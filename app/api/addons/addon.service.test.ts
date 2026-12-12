import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Addon } from "@/app/generated/prisma/client";
import { AddonService } from "./addon.service";
import type { AddonRepository } from "./types";

const addon: Addon = {
  id: "addon-a",
  restaurantId: "restaurant-a",
  name: "Моцарелла",
  price: 12900,
  imageUrl: null,
  imageKey: null,
  imageRevision: 0,
  retiredImageKeys: [],
  isAvailable: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

function repository(overrides: Partial<AddonRepository> = {}): AddonRepository {
  return {
    findPage: async () => ({ items: [addon], total: 1 }),
    findOptions: async () => [addon],
    findById: async () => addon,
    create: async () => addon,
    update: async () => addon,
    reserveImageUpload: async () => 1,
    updateImage: async () => addon,
    clearRetiredImages: async () => undefined,
    updateAvailability: async () => addon,
    delete: async () => addon,
    ...overrides,
  };
}

function imageFixture(initial: Addon = addon) {
  let current = initial;
  const deleted: string[] = [];
  const repo = repository({
    findById: async () => current,
    reserveImageUpload: async (restaurantId, addonId) => {
      assert.equal(restaurantId, addon.restaurantId);
      assert.equal(addonId, addon.id);
      current = { ...current, imageRevision: current.imageRevision + 1 };
      return current.imageRevision;
    },
    updateImage: async (
      restaurantId,
      addonId,
      revision,
      image,
      previousKey
    ) => {
      assert.equal(restaurantId, addon.restaurantId);
      assert.equal(addonId, addon.id);
      if (current.imageRevision !== revision) return null;
      assert.equal(previousKey, current.imageKey);
      current = {
        ...current,
        imageKey: image?.key ?? null,
        imageUrl: image?.url ?? null,
        imageRevision: current.imageRevision + 1,
        retiredImageKeys: previousKey
          ? [...current.retiredImageKeys, previousKey]
          : current.retiredImageKeys,
      };
      return current;
    },
    clearRetiredImages: async (_restaurantId, _addonId, keys) => {
      if (current.retiredImageKeys.join() === keys.join()) {
        current = { ...current, retiredImageKeys: [] };
      }
    },
  });
  const service = new AddonService(repo, {
    delete: async (key) => {
      deleted.push(key);
    },
    deleteMany: async (keys) => {
      for (const key of keys) {
        if (!deleted.includes(key)) deleted.push(key);
      }
    },
  });
  return { service, repo, deleted, read: () => current };
}

describe("AddonService", () => {
  it("passes the authenticated restaurant to list and every mutation", async () => {
    const calls: string[] = [];
    const service = new AddonService(
      repository({
        findPage: async (restaurantId, query) => {
          calls.push(`list:${restaurantId}:${query.page}:${query.limit}`);
          return { items: [addon], total: 1 };
        },
        findOptions: async (restaurantId) => {
          calls.push(`options:${restaurantId}`);
          return [addon];
        },
        findById: async (restaurantId, addonId) => {
          calls.push(`get:${restaurantId}:${addonId}`);
          return addon;
        },
        create: async (restaurantId, data) => {
          calls.push(`create:${restaurantId}:${data.price}`);
          return addon;
        },
        update: async (restaurantId, addonId, data) => {
          calls.push(`update:${restaurantId}:${addonId}:${data.name}`);
          return addon;
        },
        updateAvailability: async (restaurantId, addonId, value) => {
          calls.push(`availability:${restaurantId}:${addonId}:${value}`);
          return addon;
        },
        delete: async (restaurantId, addonId) => {
          calls.push(`delete:${restaurantId}:${addonId}`);
          return addon;
        },
      })
    );
    await service.getPage("restaurant-a", { page: 2, limit: 10 });
    await service.getOptions("restaurant-a");
    await service.getById("restaurant-a", "addon-a");
    await service.create("restaurant-a", { name: "Моцарелла", price: 12900 });
    await service.update("restaurant-a", "addon-a", { name: "Сыр" });
    await service.updateAvailability("restaurant-a", "addon-a", false);
    await service.delete("restaurant-a", "addon-a");
    assert.deepEqual(calls, [
      "list:restaurant-a:2:10",
      "options:restaurant-a",
      "get:restaurant-a:addon-a",
      "create:restaurant-a:12900",
      "update:restaurant-a:addon-a:Сыр",
      "availability:restaurant-a:addon-a:false",
      "delete:restaurant-a:addon-a",
    ]);
  });

  it("does not return an add-on from another restaurant", async () => {
    const service = new AddonService(
      repository({ findById: async () => null })
    );
    await assert.rejects(service.getById("restaurant-b", "addon-a"), {
      status: 404,
    });
  });

  it("replaces and removes images within the authenticated restaurant", async () => {
    const previous = { ...addon, imageKey: "old", imageUrl: "/old.webp" };
    const { service, deleted } = imageFixture(previous);
    const image = { key: "new", url: "/new.webp" };
    const revision = await service.images.reserveImageUpload(
      addon.restaurantId,
      addon.id
    );

    const saved = await service.images.attachUploadedImage(
      addon.restaurantId,
      addon.id,
      revision,
      image
    );
    assert.equal(saved.imageUrl, image.url);
    assert.deepEqual(deleted, ["old"]);
    await service.images.attachUploadedImage(
      addon.restaurantId,
      addon.id,
      revision,
      image
    );
    assert.deepEqual(deleted, ["old"]);
    assert.equal(
      (
        await service.images.removeImage(
          addon.restaurantId,
          addon.id,
          saved.imageRevision
        )
      ).imageUrl,
      null
    );
    assert.deepEqual(deleted, ["old", "new"]);
  });

  it("cleans up only the new upload when another change wins", async () => {
    const { service, repo, deleted, read } = imageFixture({
      ...addon,
      imageKey: "current",
      imageUrl: "/current.webp",
    });
    const revision = await service.images.reserveImageUpload(
      addon.restaurantId,
      addon.id
    );
    const updateImage = repo.updateImage;
    repo.updateImage = async (...args) => {
      await repo.reserveImageUpload(addon.restaurantId, addon.id);
      return updateImage(...args);
    };
    await assert.rejects(
      service.images.attachUploadedImage(
        addon.restaurantId,
        addon.id,
        revision,
        {
          key: "new",
          url: "/new.webp",
        }
      ),
      { status: 409 }
    );
    assert.deepEqual(deleted, ["new"]);
    assert.equal(read().imageKey, "current");
  });

  it("ignores an older callback after a new image has been published", async () => {
    const { service, deleted, read } = imageFixture();
    const first = { key: "first", url: "/first.webp" };
    const second = { key: "second", url: "/second.webp" };
    const firstRevision = await service.images.reserveImageUpload(
      addon.restaurantId,
      addon.id
    );
    await service.images.attachUploadedImage(
      addon.restaurantId,
      addon.id,
      firstRevision,
      first
    );
    const secondRevision = await service.images.reserveImageUpload(
      addon.restaurantId,
      addon.id
    );
    await service.images.attachUploadedImage(
      addon.restaurantId,
      addon.id,
      secondRevision,
      second
    );

    await assert.rejects(
      service.images.attachUploadedImage(
        addon.restaurantId,
        addon.id,
        firstRevision,
        first
      ),
      { status: 409 }
    );
    assert.equal(read().imageKey, second.key);
    assert.ok(deleted.includes(first.key));
    assert.ok(deleted.every((key) => key === first.key));
  });

  it("publishes the same upload only once when two callbacks overlap", async () => {
    const { service, deleted } = imageFixture({
      ...addon,
      imageKey: "old",
      imageUrl: "/old.webp",
    });
    const image = { key: "new", url: "/new.webp" };
    const revision = await service.images.reserveImageUpload(
      addon.restaurantId,
      addon.id
    );
    const [first, second] = await Promise.all([
      service.images.attachUploadedImage(
        addon.restaurantId,
        addon.id,
        revision,
        image
      ),
      service.images.attachUploadedImage(
        addon.restaurantId,
        addon.id,
        revision,
        image
      ),
    ]);

    assert.equal(first.imageKey, second.imageKey);
    assert.equal(first.imageRevision, second.imageRevision);
    assert.equal(first.imageRevision, revision + 1);
    assert.deepEqual(deleted, ["old"]);
  });

  it("keeps the active file when a callback repeats during a pending replacement", async () => {
    const { service, read, deleted } = imageFixture();
    const first = { key: "first", url: "/first.webp" };
    const firstRevision = await service.images.reserveImageUpload(
      addon.restaurantId,
      addon.id
    );
    await service.images.attachUploadedImage(
      addon.restaurantId,
      addon.id,
      firstRevision,
      first
    );
    await service.images.reserveImageUpload(addon.restaurantId, addon.id);
    await service.images.attachUploadedImage(
      addon.restaurantId,
      addon.id,
      firstRevision,
      first
    );

    assert.equal(read().imageKey, first.key);
    assert.deepEqual(deleted, []);
  });

  it("invalidates the pending upload when the image is removed", async () => {
    const { service, deleted, read } = imageFixture();
    const revision = await service.images.reserveImageUpload(
      addon.restaurantId,
      addon.id
    );
    await service.images.removeImage(addon.restaurantId, addon.id, revision);

    await assert.rejects(
      service.images.attachUploadedImage(
        addon.restaurantId,
        addon.id,
        revision,
        {
          key: "pending",
          url: "/pending.webp",
        }
      ),
      { status: 409 }
    );
    assert.equal(read().imageKey, null);
    assert.deepEqual(deleted, ["pending"]);
  });

  it("keeps the uploaded file when the update committed before the response was lost", async () => {
    const { service, repo, deleted } = imageFixture({
      ...addon,
      imageKey: "old",
      imageUrl: "/old.webp",
    });
    const revision = await service.images.reserveImageUpload(
      addon.restaurantId,
      addon.id
    );
    const updateImage = repo.updateImage;
    repo.updateImage = async (...args) => {
      await updateImage(...args);
      throw new Error("Database response lost");
    };

    const saved = await service.images.attachUploadedImage(
      addon.restaurantId,
      addon.id,
      revision,
      {
        key: "new",
        url: "/new.webp",
      }
    );
    assert.equal(saved.imageKey, "new");
    assert.deepEqual(deleted, ["old"]);
  });

  it("preserves the uploaded file when the write and its verification both fail", async () => {
    const { service, repo, deleted } = imageFixture();
    const revision = await service.images.reserveImageUpload(
      addon.restaurantId,
      addon.id
    );
    const writeError = new Error("Database write result unavailable");
    repo.updateImage = async () => {
      repo.findById = async () => {
        throw new Error("Database read unavailable");
      };
      throw writeError;
    };

    await assert.rejects(
      service.images.attachUploadedImage(
        addon.restaurantId,
        addon.id,
        revision,
        {
          key: "retry",
          url: "/retry.webp",
        }
      ),
      writeError
    );
    assert.deepEqual(deleted, []);
  });

  it("rejects deletion from an editor showing an older image", async () => {
    const old = { ...addon, imageKey: "old", imageUrl: "/old.webp" };
    const { service, deleted, read } = imageFixture(old);
    const revision = await service.images.reserveImageUpload(
      addon.restaurantId,
      addon.id
    );
    await service.images.attachUploadedImage(
      addon.restaurantId,
      addon.id,
      revision,
      {
        key: "latest",
        url: "/latest.webp",
      }
    );

    await assert.rejects(
      service.images.removeImage(
        addon.restaurantId,
        addon.id,
        old.imageRevision
      ),
      { status: 409 }
    );
    assert.equal(read().imageKey, "latest");
    assert.deepEqual(deleted, ["old"]);
  });

  it("resumes cleanup on callback replay after the commit and verification responses were lost", async () => {
    const { service, repo, deleted, read } = imageFixture({
      ...addon,
      imageKey: "old",
      imageUrl: "/old.webp",
    });
    const revision = await service.images.reserveImageUpload(
      addon.restaurantId,
      addon.id
    );
    const image = { key: "new", url: "/new.webp" };
    const updateImage = repo.updateImage;
    const findById = repo.findById;
    repo.updateImage = async (...args) => {
      await updateImage(...args);
      repo.findById = async () => {
        throw new Error("Read unavailable");
      };
      throw new Error("Commit response lost");
    };

    await assert.rejects(
      service.images.attachUploadedImage(
        addon.restaurantId,
        addon.id,
        revision,
        image
      ),
      /Commit response lost/
    );
    assert.deepEqual(read().retiredImageKeys, ["old"]);
    assert.deepEqual(deleted, []);

    repo.findById = findById;
    await service.images.attachUploadedImage(
      addon.restaurantId,
      addon.id,
      revision,
      image
    );
    assert.equal(read().imageKey, "new");
    assert.deepEqual(read().retiredImageKeys, []);
    assert.deepEqual(deleted, ["old"]);
  });
});
