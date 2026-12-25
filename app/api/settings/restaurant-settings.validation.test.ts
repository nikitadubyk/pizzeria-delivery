import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { getIn, validateYupSchema, yupToFormErrors } from "formik";
import { ValidationError } from "yup";

import { DELIVERY_PRICE_MAX } from "@/api-contracts";
import { validateRequestData } from "@/app/api/common/validate-request";
import {
  getInvalidSettingsTab,
  getRestaurantSettingsFormInitialValues,
  getRestaurantSettingsPatch,
  getRestaurantSettingsRequest,
  hasRestaurantSettingsChanges,
  restaurantSettingsFormValidationSchema,
} from "@/app/r/[slug]/admin/(protected)/settings/config";
import { getWeekFromFirstDay } from "@/components/admin/settings/config";

import {
  createWorkingWeek,
  createRestaurantSettings,
} from "./restaurant-settings.fixtures";
import { updateRestaurantSettingsRequestSchema } from "./restaurant-settings.validation";

const schedule = {
  ...createRestaurantSettings(),
  workingHours: createWorkingWeek({
    open: "09:00",
    close: "23:00",
    closed: false,
  }),
};

const initialForm = getRestaurantSettingsFormInitialValues(schedule);

describe("restaurant settings tabs", () => {
  it("saves the pickup switch independently or together with the site color", async () => {
    const form = { ...initialForm, pickupEnabled: false };
    assert.deepEqual(getRestaurantSettingsPatch(form, initialForm), {
      pickupEnabled: false,
    });
    form.primaryColor = "#1A2B3C";
    await validateYupSchema(form, restaurantSettingsFormValidationSchema);
    const patch = getRestaurantSettingsPatch(form, initialForm);
    assert.deepEqual(patch, { pickupEnabled: false, primaryColor: "#1a2b3c" });
    assert.deepEqual(
      await updateRestaurantSettingsRequestSchema.validate(patch),
      patch
    );
  });

  it("identifies which tab needs attention after a failed submit", () => {
    assert.equal(getInvalidSettingsTab({}), null);
    assert.equal(
      getInvalidSettingsTab({ primaryColor: "color" }),
      "appearance"
    );
    assert.equal(
      getInvalidSettingsTab({ primaryColor: "color", phone: "phone" }),
      "general"
    );
    assert.equal(getInvalidSettingsTab({ workingHours: "hours" }), "general");
  });
});

describe("restaurant schedule", () => {
  it("copies Monday to all days, including days off, and keeps each day editable", async () => {
    const hours = createWorkingWeek();
    hours[0] = { open: "09:00", close: "18:00", closed: false };
    hours[1] = { open: "22:00", close: "02:00", closed: false };

    const week = getWeekFromFirstDay(hours);
    assert.ok(week);
    assert.deepEqual(week, createWorkingWeek(hours[1]));
    assert.equal(getWeekFromFirstDay(week), null);
    await updateRestaurantSettingsRequestSchema.validate({
      workingHours: week,
    });

    week[2].closed = true;
    assert.equal(week[1].closed, false);
    assert.equal(hours[2].closed, true);
    assert.equal(hours[0].open, "09:00");
  });

  it("does not copy a day off or incomplete or invalid Monday hours", () => {
    const hours = createWorkingWeek();
    for (const shift of [
      { open: "08:00", close: "22:00", closed: true },
      { open: "08:00", close: "", closed: false },
      { open: "08:00", close: "08:00", closed: false },
      { open: "08:00", close: "25:00", closed: false },
    ]) {
      hours[1] = shift;
      assert.equal(getWeekFromFirstDay(hours), null);
    }
  });

  it("sends only changed fields and accepts a night shift and a day off", async () => {
    const settings = { ...schedule, deliveryPrice: 12345 };
    const initial = getRestaurantSettingsFormInitialValues(settings);
    const form = structuredClone(initial);
    assert.equal(getRestaurantSettingsPatch(form, initial), null);
    form.workingHours[6].close = "01:30";
    form.workingHours[0].closed = true;
    await validateYupSchema(form, restaurantSettingsFormValidationSchema);
    const patch = getRestaurantSettingsPatch(form, initial);
    assert.deepEqual(patch, { workingHours: form.workingHours });
    assert.deepEqual(
      await updateRestaurantSettingsRequestSchema.validate(patch),
      patch
    );
  });

  it("reports all overnight overlaps on the affected opening fields, including Sunday", async () => {
    const workingHours = createWorkingWeek();
    for (const [start, next] of [
      [6, 0],
      [1, 2],
    ]) {
      workingHours[start] = { open: "22:00", close: "02:00", closed: false };
      workingHours[next] = { open: "01:10", close: "04:10", closed: false };
    }

    const form = { ...initialForm, workingHours };
    for (const validation of [
      () => validateYupSchema(form, restaurantSettingsFormValidationSchema),
      () =>
        updateRestaurantSettingsRequestSchema.validate(
          { workingHours },
          { abortEarly: false }
        ),
    ]) {
      await assert.rejects(validation, (error: unknown) => {
        assert.ok(error instanceof ValidationError);
        const errors = yupToFormErrors(error);
        for (const day of [0, 2]) {
          assert.equal(
            getIn(errors, `workingHours[${day}].open`),
            "Открытие раньше окончания предыдущей смены"
          );
        }
        return true;
      });
    }
  });

  it("allows back-to-back shifts and ignores times stored on days off", async () => {
    const workingHours = createWorkingWeek();
    workingHours[0] = { open: "22:00", close: "02:00", closed: false };
    workingHours[1] = { open: "02:00", close: "01:00", closed: false };
    workingHours[2] = { open: "00:30", close: "04:00", closed: true };

    await validateYupSchema(
      { ...initialForm, workingHours },
      restaurantSettingsFormValidationSchema
    );
    assert.deepEqual(
      await updateRestaurantSettingsRequestSchema.validate({ workingHours }),
      { workingHours }
    );
  });

  it("accepts all delivery intervals and strips unknown settings from PATCH", async () => {
    for (const intervalMinutes of [15, 30, 60]) {
      const minutes = { intervalMinutes, leadMinutes: 0 };
      assert.deepEqual(
        await updateRestaurantSettingsRequestSchema.validate({
          ...minutes,
          restaurantId: "another",
          slug: "another",
        }),
        minutes
      );
    }
  });

  it("allows empty times only on days off and keeps interval minutes numeric", async () => {
    const form = getRestaurantSettingsFormInitialValues(
      createRestaurantSettings()
    );
    assert.equal(form.intervalMinutes, 15);
    form.intervalMinutes = 60;
    await validateYupSchema(form, restaurantSettingsFormValidationSchema);
    const request = getRestaurantSettingsRequest(form);
    assert.equal(request.intervalMinutes, 60);
    assert.deepEqual(
      await updateRestaurantSettingsRequestSchema.validate(request),
      request
    );

    form.workingHours[1].closed = false;
    await assert.rejects(
      validateYupSchema(form, restaurantSettingsFormValidationSchema)
    );
    await assert.rejects(
      updateRestaurantSettingsRequestSchema.validate(
        getRestaurantSettingsRequest(form)
      )
    );
  });

  it("rejects incomplete weeks, invalid shifts and unsupported minutes in both schemas", async () => {
    const week = schedule.workingHours;
    for (const patch of [
      { workingHours: week.slice(1) },
      { workingHours: [...week, week[0]] },
      ...[
        { open: "9:00" },
        { close: "25:00" },
        { close: "09:00" },
        { closed: null },
        { closed: "false" },
      ].map((change) => ({
        workingHours: [{ ...week[0], ...change }, ...week.slice(1)],
      })),
      { intervalMinutes: 45 },
      { intervalMinutes: "1 5" },
      { intervalMinutes: ["15invalid"] },
      { leadMinutes: [30] },
      { leadMinutes: -1 },
      { leadMinutes: 1.5 },
      { leadMinutes: null },
    ]) {
      await assert.rejects(
        updateRestaurantSettingsRequestSchema.validate(patch)
      );
      await assert.rejects(
        validateYupSchema(
          {
            ...initialForm,
            ...patch,
          },
          restaurantSettingsFormValidationSchema
        )
      );
    }
  });
});

describe("restaurant settings request validation", () => {
  it("reports invalid settings, weeks, days and times in Russian", async () => {
    const week = createWorkingWeek();
    const withDay = (day: unknown) => ({
      workingHours: [day, ...week.slice(1)],
    });
    const cases: [unknown, string][] = [
      [null, "Некорректные данные настроек"],
      [{ workingHours: null }, "Укажите график на все дни недели"],
      [{ workingHours: {} }, "Укажите график на все дни недели"],
      [withDay(null), "Укажите график работы на день"],
      [withDay([]), "Укажите график работы на день"],
      [withDay({ ...week[0], open: null }), "Введите время в формате ЧЧ:ММ"],
      [withDay({ ...week[0], close: [] }), "Введите время в формате ЧЧ:ММ"],
      [withDay({ closed: false, open: null, close: "15:00" }), "Укажите время"],
    ];
    for (const [body, message] of cases) {
      await assert.rejects(
        validateRequestData(body, updateRestaurantSettingsRequestSchema),
        { status: 400, message }
      );
    }
  });

  it("accepts an integer delivery price in kopecks and strips unknown fields", async () => {
    assert.deepEqual(
      await updateRestaurantSettingsRequestSchema.validate(
        {
          deliveryPrice: 30_000,
          restaurantId: "untrusted-restaurant-id",
        },
        { stripUnknown: true }
      ),
      { deliveryPrice: 30_000 }
    );
  });

  it("accepts free delivery", async () => {
    assert.deepEqual(
      await updateRestaurantSettingsRequestSchema.validate({
        deliveryPrice: 0,
      }),
      { deliveryPrice: 0 }
    );
  });

  it("rejects strings and arrays instead of coercing them to kopecks", async () => {
    for (const deliveryPrice of ["300", "1 5", [300], ["15invalid"]]) {
      await assert.rejects(
        updateRestaurantSettingsRequestSchema.validate({ deliveryPrice }),
        { message: "Введите цену доставки" }
      );
    }
  });

  it("rejects negative, fractional, and overflowing prices", async () => {
    for (const value of [-1, 100.5, DELIVERY_PRICE_MAX + 1]) {
      await assert.rejects(
        updateRestaurantSettingsRequestSchema.validate({
          deliveryPrice: value,
        })
      );
    }
  });
});

describe("restaurant order settings", () => {
  it("preserves saved coordinates after undoing manual city or address edits", () => {
    const initial = getRestaurantSettingsFormInitialValues({
      ...schedule,
      city: "Москва",
      address: "ул. Лесная, д. 5",
      coordinates: [37.58, 55.78],
    });
    for (const field of ["city", "address"] as const) {
      const draft = { ...initial, coordinates: null };
      draft[field] += "1";
      assert.deepEqual(getRestaurantSettingsPatch(draft, initial), {
        [field]: draft[field],
        coordinates: null,
      });

      draft[field] = ` ${initial[field]} `;
      assert.equal(getRestaurantSettingsPatch(draft, initial), null);
      assert.equal(hasRestaurantSettingsChanges(draft, initial), false);
      draft.pickupEnabled = false;
      assert.deepEqual(getRestaurantSettingsPatch(draft, initial), {
        pickupEnabled: false,
      });
    }

    const selected = structuredClone(initial);
    selected.coordinates = [37.59, 55.79];
    assert.equal(hasRestaurantSettingsChanges(selected, initial), true);
    assert.deepEqual(getRestaurantSettingsPatch(selected, initial), {
      coordinates: selected.coordinates,
    });
  });

  it("disables save when reselecting a payment method only changes the order", () => {
    const form = structuredClone(initialForm);
    form.paymentMethods = ["card"];
    assert.equal(hasRestaurantSettingsChanges(form, initialForm), true);
    form.paymentMethods.push("cash");
    assert.equal(hasRestaurantSettingsChanges(form, initialForm), false);
    assert.equal(getRestaurantSettingsPatch(form, initialForm), null);
  });

  it("ignores hidden delivery drafts for save and keeps them for re-enabling", () => {
    const initial = { ...initialForm, deliveryEnabled: false };
    const form = { ...initial, deliveryEnabled: true, deliveryPrice: "200" };
    assert.equal(hasRestaurantSettingsChanges(form, initial), true);
    form.deliveryEnabled = false;
    assert.equal(hasRestaurantSettingsChanges(form, initial), false);
    assert.equal(getRestaurantSettingsPatch(form, initial), null);
    assert.equal(
      hasRestaurantSettingsChanges({ ...form, deliveryPrice: "" }, initial),
      false
    );
    form.deliveryEnabled = true;
    assert.deepEqual(getRestaurantSettingsPatch(form, initial), {
      deliveryEnabled: true,
      deliveryPrice: 20000,
    });
  });

  it("keeps price validation available while typing and ignores equivalent prices", async () => {
    for (const deliveryPrice of ["", ".", "99999999999999999"]) {
      const form = { ...initialForm, deliveryPrice };
      assert.equal(hasRestaurantSettingsChanges(form, initialForm), true);
      await assert.rejects(
        validateYupSchema(form, restaurantSettingsFormValidationSchema),
        ValidationError
      );
    }
    assert.equal(
      hasRestaurantSettingsChanges(
        { ...initialForm, deliveryPrice: "0.00" },
        initialForm
      ),
      false
    );
  });

  it("skips hidden delivery fields even when a draft is incomplete", async () => {
    const form = {
      ...initialForm,
      deliveryEnabled: false,
      deliveryPrice: "",
      leadMinutes: -1,
      intervalMinutes: 60 as const,
    };
    await validateYupSchema(form, restaurantSettingsFormValidationSchema);
    assert.deepEqual(getRestaurantSettingsPatch(form, initialForm), {
      deliveryEnabled: false,
    });
    assert.equal(
      getRestaurantSettingsPatch(form, {
        ...initialForm,
        deliveryEnabled: false,
      }),
      null
    );
    await assert.rejects(
      validateYupSchema(
        { ...form, deliveryEnabled: true },
        restaurantSettingsFormValidationSchema
      ),
      ValidationError
    );
    await assert.rejects(
      validateYupSchema(
        { ...form, phone: "123" },
        restaurantSettingsFormValidationSchema
      ),
      ValidationError
    );
  });

  it("restores delivery drafts on re-enable and saves only visible changes", async () => {
    const form = {
      ...initialForm,
      deliveryEnabled: false,
      deliveryPrice: "200",
      leadMinutes: 45,
      intervalMinutes: 30 as const,
      pickupEnabled: false,
    };
    assert.deepEqual(getRestaurantSettingsPatch(form, initialForm), {
      deliveryEnabled: false,
      pickupEnabled: false,
    });
    form.deliveryEnabled = true;
    await validateYupSchema(form, restaurantSettingsFormValidationSchema);
    assert.deepEqual(getRestaurantSettingsPatch(form, initialForm), {
      deliveryPrice: 20000,
      leadMinutes: 45,
      intervalMinutes: 30,
      pickupEnabled: false,
    });
  });

  it("serializes only changes, preserving zero, false and explicit resets", async () => {
    const initial = getRestaurantSettingsFormInitialValues({
      ...schedule,
      city: "Москва",
      address: "ул. Лесная, д. 5",
      coordinates: [37.58, 55.78],
      phone: "+79991234567",
      deliveryPrice: 50_025,
    });

    assert.equal(initial.deliveryPrice, 500.25);
    assert.deepEqual(
      getRestaurantSettingsPatch(
        {
          ...initial,
          paymentMethods: ["card", "cash"],
          deliveryPrice: "500.25",
        },
        initial
      ),
      null
    );
    const form = {
      ...initial,
      city: " Москва ",
      address: " ул. Лесная, д. 7 ",
      coordinates: null,
      phone: "",
      pickupEnabled: false,
      deliveryPrice: "0",
    };
    await validateYupSchema(form, restaurantSettingsFormValidationSchema);
    const patch = getRestaurantSettingsPatch(form, initial);
    assert.deepEqual(patch, {
      address: "ул. Лесная, д. 7",
      coordinates: null,
      phone: null,
      pickupEnabled: false,
      deliveryPrice: 0,
    });
    assert.deepEqual(
      await updateRestaurantSettingsRequestSchema.validate(patch),
      patch
    );
  });

  it("clears blank contacts without resetting omitted fields", async () => {
    const form = {
      ...initialForm,
      city: "  ",
      phone: "",
      address: " ",
      addressComment: "",
    };
    await validateYupSchema(form, restaurantSettingsFormValidationSchema);
    assert.deepEqual(
      await updateRestaurantSettingsRequestSchema.validate({
        city: form.city,
        phone: form.phone,
        address: form.address,
      }),
      { city: null, phone: null, address: null }
    );
    assert.equal(getRestaurantSettingsPatch(form, initialForm), null);
  });

  it("accepts manual addresses and normalizes contacts without accepting tenant or raw DB fields", async () => {
    assert.deepEqual(
      await validateRequestData(
        {
          city: " Казань  ",
          address: " ул. Баумана, 1 ",
          addressComment: "  ",
          phone: " +79991234567 ",
          pickupEnabled: false,
          paymentMethods: ["cash"],
          restaurantId: "another",
          longitude: 30,
          latitude: 40,
        },
        updateRestaurantSettingsRequestSchema
      ),
      {
        city: "Казань",
        address: "ул. Баумана, 1",
        addressComment: null,
        phone: "+79991234567",
        pickupEnabled: false,
        paymentMethods: ["cash"],
      }
    );
  });

  it("rejects malformed contacts, coordinates, times, switches and payment selections in both schemas", async () => {
    for (const patch of [
      { city: 12 },
      { city: "123" },
      { address: "ул. Лесная" },
      { address: ["ул. Лесная, д. 5"] },
      { address: {} },
      { phone: "+7999" },
      { addressComment: "а".repeat(501) },
      { coordinates: [0] },
      { coordinates: [0, 0, 0] },
      { coordinates: [181, 0] },
      { coordinates: [0, -91] },
      { coordinates: ["1", 2] },
      { coordinates: [null, 0] },
      { deliveryEnabled: "false" },
      { pickupEnabled: 1 },
      { paymentMethods: [] },
      { paymentMethods: ["card", "card"] },
      { paymentMethods: ["online"] },
      { paymentMethods: "cash" },
      { paymentMethods: [null] },
    ]) {
      await assert.rejects(
        validateRequestData(patch, updateRestaurantSettingsRequestSchema),
        { status: 400 }
      );
      await assert.rejects(
        validateYupSchema(
          { ...initialForm, ...patch },
          restaurantSettingsFormValidationSchema
        ),
        ValidationError
      );
    }
  });

  it("rejects empty updates and ignores deferred settings", async () => {
    const deferred = {
      deliveryMinOrder: 100,
      pickupMinOrder: 200,
      pickupPrepMinutes: 20,
      freeDeliveryFrom: 300,
      timeZone: "UTC",
    };
    assert.deepEqual(
      await updateRestaurantSettingsRequestSchema.validate({
        ...deferred,
        deliveryEnabled: false,
      }),
      { deliveryEnabled: false }
    );
    for (const patch of [{}, { restaurantId: "other" }, deferred]) {
      await assert.rejects(
        updateRestaurantSettingsRequestSchema.validate(patch)
      );
    }
  });
});

describe("restaurant settings color validation", () => {
  it("allows clearing the color in Formik and sends null", async () => {
    const initial = { ...initialForm, primaryColor: "#123456" };
    const values = { ...initial, primaryColor: "" };
    await validateYupSchema(values, restaurantSettingsFormValidationSchema);
    assert.deepEqual(getRestaurantSettingsPatch(values, initial), {
      primaryColor: null,
    });
  });

  it("resets explicitly empty colors and preserves an omitted color", async () => {
    const values = { deliveryPrice: 30_000 };

    for (const primaryColor of [null, "", "  "]) {
      assert.deepEqual(
        await updateRestaurantSettingsRequestSchema.validate({
          ...values,
          primaryColor,
        }),
        { ...values, primaryColor: null }
      );
    }

    assert.deepEqual(
      await updateRestaurantSettingsRequestSchema.validate(values),
      values
    );
    assert.deepEqual(
      await updateRestaurantSettingsRequestSchema.validate({
        ...values,
        primaryColor: "  #1A2B3C  ",
      }),
      { ...values, primaryColor: "#1a2b3c" }
    );
  });

  it("reports invalid color values in Russian in the form and API", async () => {
    const message = { message: "Введите цвет в формате #RRGGBB" };

    await assert.rejects(
      validateYupSchema(
        { ...initialForm, deliveryPrice: 300, primaryColor: "#123" },
        restaurantSettingsFormValidationSchema
      ),
      message
    );
    await assert.rejects(
      updateRestaurantSettingsRequestSchema.validate({
        deliveryPrice: 30_000,
        primaryColor: {},
      }),
      message
    );
  });
});
