import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { getIn, validateYupSchema, yupToFormErrors } from "formik";
import { ValidationError } from "yup";

import {
  DELIVERY_PRICE_MAX,
  type RestaurantScheduleSettings,
} from "@/api-contracts";
import { validateRequestData } from "@/app/api/common/validate-request";
import {
  getRestaurantSettingsFormInitialValues,
  getRestaurantSettingsPatch,
  getRestaurantSettingsRequest,
  restaurantSettingsFormValidationSchema,
} from "@/app/r/[slug]/admin/(protected)/settings/config";
import { getWeekFromFirstDay } from "@/components/admin/settings/config";

import { createWorkingWeek } from "./restaurant-settings.fixtures";
import { updateRestaurantSettingsRequestSchema } from "./restaurant-settings.validation";

const schedule: RestaurantScheduleSettings = {
  workingHours: createWorkingWeek({
    open: "09:00",
    close: "23:00",
    closed: false,
  }),
  intervalMinutes: 15,
  leadMinutes: 30,
};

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
    const settings = { ...schedule, primaryColor: null, deliveryPrice: 12345 };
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

    const form = {
      ...schedule,
      workingHours,
      primaryColor: "",
      deliveryPrice: 0,
    };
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
      { ...schedule, workingHours, primaryColor: "", deliveryPrice: 0 },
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
          timeZone: "UTC",
        }),
        minutes
      );
    }
  });

  it("allows empty times only on days off and keeps interval minutes numeric", async () => {
    const form = getRestaurantSettingsFormInitialValues({
      ...schedule,
      deliveryPrice: 0,
      primaryColor: null,
      workingHours: createWorkingWeek(),
    });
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
            ...schedule,
            deliveryPrice: 0,
            primaryColor: "",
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

describe("restaurant settings color validation", () => {
  it("allows clearing the color in Formik and sends null", async () => {
    const values = getRestaurantSettingsFormInitialValues({
      ...schedule,
      deliveryPrice: 30_000,
      primaryColor: null,
    });

    await validateYupSchema(values, restaurantSettingsFormValidationSchema);
    assert.deepEqual(getRestaurantSettingsRequest(values), {
      ...schedule,
      deliveryPrice: 30_000,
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
        { ...schedule, deliveryPrice: 300, primaryColor: "#123" },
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
