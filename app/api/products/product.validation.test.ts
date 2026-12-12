import { getChangedFields } from "@/lib/changed-fields";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { validateYupSchema } from "formik";

import { HttpStatus } from "@/app/api/common/api-response";
import { validateRequestData } from "@/app/api/common/validate-request";
import {
  getProductFormInitialValues,
  getProductRequestData,
  productFormValidationSchema,
} from "@/components/admin/config";

import {
  createProductRequestSchema,
  productListQuerySchema,
  updateProductAvailabilityRequestSchema,
  updateProductRequestSchema,
} from "./product.validation";

describe("product request validation", () => {
  it("normalizes product input and strips tenant fields", async () => {
    const result = await createProductRequestSchema.validate(
      {
        categoryId: " category-id ",
        name: " Маргарита ",
        description: " ",
        baseComposition: " Тесто, соус, сыр ",
        sortOrder: 10,
        isAvailable: true,
        variants: [
          {
            name: " 30 см ",
            price: 57_900,
            weight: " 520 г ",
            isAvailable: true,
            restaurantId: "untrusted-restaurant-id",
          },
        ],
        restaurantId: "untrusted-restaurant-id",
        imageKey: "untrusted-key",
      },
      { stripUnknown: true }
    );

    assert.deepEqual(result, {
      categoryId: "category-id",
      name: "Маргарита",
      description: null,
      baseComposition: "Тесто, соус, сыр",
      sortOrder: 10,
      isAvailable: true,
      variants: [
        {
          name: "30 см",
          price: 57_900,
          weight: "520 г",
          isAvailable: true,
        },
      ],
    });
  });

  it("applies list defaults and casts filters", async () => {
    assert.deepEqual(
      await productListQuerySchema.validate({ isAvailable: "false" }),
      { page: 1, limit: 20, isAvailable: false }
    );
  });

  it("accepts null to remove optional product content", async () => {
    assert.deepEqual(
      await updateProductRequestSchema.validate({
        description: null,
      }),
      { description: null }
    );
  });

  it("sets and clears product promotions, and rejects invalid promotions", async () => {
    for (const promotion of [
      { badge: "NEW", discountPercent: 20 },
      { badge: "BEST_PRICE", discountPercent: 100 },
      { badge: null, discountPercent: null },
    ]) {
      assert.deepEqual(
        await updateProductRequestSchema.validate(promotion),
        promotion
      );
    }

    for (const invalid of [
      { badge: "HIT" },
      { discountPercent: 0 },
      { discountPercent: 12.5 },
      { discountPercent: 101 },
    ]) {
      await assert.rejects(updateProductRequestSchema.validate(invalid));
    }
  });

  it("accepts only the visibility flag for quick updates", async () => {
    assert.deepEqual(
      await updateProductAvailabilityRequestSchema.validate(
        {
          isAvailable: false,
          name: "Подменённое название",
          price: 1,
          restaurantId: "other-restaurant",
        },
        { stripUnknown: true }
      ),
      { isAvailable: false }
    );
    await assert.rejects(updateProductAvailabilityRequestSchema.validate({}));
  });

  it("only sends edited visibility when updating a product", () => {
    const values = getProductFormInitialValues(null, "category-id");
    values.variants[0].price = 579;

    assert.equal(getProductRequestData(values).isAvailable, false);
    const initial = getProductRequestData(values);
    assert.equal(
      getChangedFields(getProductRequestData(structuredClone(values)), initial),
      null
    );
    assert.deepEqual(
      getChangedFields(
        getProductRequestData({ ...values, isAvailable: true }),
        initial
      ),
      { isAvailable: true }
    );
  });
  it("only sends normalized changes, including empty selections and ordered variants", () => {
    const form = getProductFormInitialValues(null, "category");
    form.variants = [
      { ...form.variants[0], id: "a", name: "Small", price: 10 },
      { ...form.variants[0], id: "b", name: "Large", price: 15 },
    ];
    form.addonIds = ["cheese"];
    const initial = getProductRequestData(form);
    const edit = structuredClone(form);
    edit.name = "  ";
    assert.equal(getChangedFields(getProductRequestData(edit), initial), null);
    edit.name = " Pizza ";
    assert.deepEqual(getChangedFields(getProductRequestData(edit), initial), {
      name: "Pizza",
    });
    edit.variants.reverse();
    edit.addonIds = [];
    const data = getProductRequestData(edit);
    assert.deepEqual(getChangedFields(data, initial), {
      name: "Pizza",
      variants: data.variants,
      addonIds: [],
    });
  });

  it("normalizes a list search", async () => {
    assert.deepEqual(
      await productListQuerySchema.validate({ search: "  сыр  " }),
      { page: 1, limit: 20, search: "сыр" }
    );
  });

  it("rejects empty updates and invalid sort order", async () => {
    await assert.rejects(updateProductRequestSchema.validate({}));
    await assert.rejects(
      createProductRequestSchema.validate({
        categoryId: "category-id",
        name: "Маргарита",
        sortOrder: -1,
        variants: [{ price: 57_900 }],
      })
    );
  });

  it("requires a variant and accepts a single unnamed variant", async () => {
    const product = { categoryId: "category-id", name: "Маргарита" };
    const variants = [{ price: 57_900 }];

    assert.deepEqual(
      await createProductRequestSchema.validate({ ...product, variants }),
      { ...product, variants }
    );
    assert.deepEqual(await updateProductRequestSchema.validate({ variants }), {
      variants,
    });
    await assert.rejects(
      createProductRequestSchema.validate(product),
      /Добавьте хотя бы один вариант с ценой/
    );
    await assert.rejects(
      createProductRequestSchema.validate({ ...product, variants: [] }),
      /Добавьте хотя бы один вариант с ценой/
    );
    await assert.rejects(
      updateProductRequestSchema.validate({ variants: [] }),
      /Добавьте хотя бы один вариант с ценой/
    );
  });

  it("requires integer variant prices in kopecks", async () => {
    for (const price of [undefined, 57_900.5]) {
      await assert.rejects(
        createProductRequestSchema.validate({
          categoryId: "category-id",
          name: "Маргарита",
          variants: [{ price }],
        }),
        /Цена варианта/
      );
    }
  });

  it("reports invalid variant payloads as localized bad requests", async () => {
    const product = { categoryId: "category-id", name: "Маргарита" };
    const cases = [
      { variants: [null], message: "Некорректный вариант продукта" },
      {
        variants: [{ name: "30 см", price: 57_900 }, null],
        message: "Некорректный вариант продукта",
      },
      { variants: [0], message: "Некорректный вариант продукта" },
      { variants: [{ price: 57_900, name: [] }], message: "Введите текст" },
      { variants: {}, message: "Укажите варианты продукта списком" },
    ];

    for (const { variants, message } of cases) {
      const expected = { status: HttpStatus.BAD_REQUEST, message };
      await assert.rejects(
        validateRequestData(
          { ...product, variants },
          createProductRequestSchema
        ),
        expected
      );
      await assert.rejects(
        validateRequestData({ variants }, updateProductRequestSchema),
        expected
      );
    }
  });

  it("starts the form with an unnamed variant that requires a price", async () => {
    const values = getProductFormInitialValues(null, "category-id");
    values.name = "Маргарита";

    assert.equal(values.variants.length, 1);
    assert.equal(values.variants[0].price, "");
    await assert.rejects(
      validateYupSchema(values, productFormValidationSchema),
      /Введите цену/
    );
    await assert.rejects(
      validateYupSchema(
        { ...values, variants: [] },
        productFormValidationSchema
      ),
      /Добавьте хотя бы один вариант с ценой/
    );

    values.variants[0].price = "579.50";
    await validateYupSchema(values, productFormValidationSchema);
    assert.deepEqual(getProductRequestData(values).variants, [
      {
        id: undefined,
        name: null,
        price: 57_950,
        weight: null,
        isAvailable: true,
      },
    ]);
  });

  it("requires names when a product has multiple variants", async () => {
    await assert.rejects(
      createProductRequestSchema.validate({
        categoryId: "category-id",
        name: "Маргарита",
        variants: [{ price: 49_900 }, { name: "30 см", price: 57_900 }],
      })
    );
  });

  it("accepts unique removable ingredients and paid add-ons", async () => {
    const result = await createProductRequestSchema.validate(
      {
        categoryId: "category-id",
        name: "Маргарита",
        variants: [{ price: 57_900 }],
        removableIngredientIds: [" mozzarella "],
        addonIds: [" extra-cheese "],
      },
      { stripUnknown: true }
    );

    assert.deepEqual(result.removableIngredientIds, ["mozzarella"]);
    assert.deepEqual(result.addonIds, ["extra-cheese"]);
  });

  it("rejects duplicate removable ingredients and add-ons", async () => {
    await assert.rejects(
      createProductRequestSchema.validate({
        categoryId: "category-id",
        name: "Маргарита",
        variants: [{ price: 57_900 }],
        removableIngredientIds: ["cheese", "cheese"],
      }),
      /Ингредиент выбран несколько раз/i
    );
    await assert.rejects(
      createProductRequestSchema.validate({
        categoryId: "category-id",
        name: "Маргарита",
        variants: [{ price: 57_900 }],
        addonIds: ["extra-cheese", "extra-cheese"],
      }),
      /Добавка выбрана несколько раз/i
    );
  });
});
