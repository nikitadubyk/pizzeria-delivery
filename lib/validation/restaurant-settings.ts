import * as yup from "yup";

import { PAYMENT_METHODS, type PaymentMethod } from "@/api-contracts/payments";
import { USER_PHONE_PATTERN } from "@/api-contracts/super-admin";
import {
  DELIVERY_INTERVALS,
  RESTAURANT_PRIMARY_COLOR_PATTERN,
  type DeliveryInterval,
  type WorkingDay,
} from "@/api-contracts/restaurant-settings";
import { daysInWeek, timePattern } from "@/lib/delivery-time";
import { hasUniqueIds, trimmedTextSchema } from "./common";
import { optionalDeliveryAddressSchema } from "./delivery-address";

const invalidColorMessage = "Введите цвет в формате #RRGGBB";
const weekMessage = "Укажите график на все дни недели";
const dayMessage = "Укажите график работы на день";
const timeMessage = "Введите время в формате ЧЧ:ММ";
const closedMessage = "Укажите, выходной ли это";
const intervalMessage = "Выберите интервал доставки";
const leadTimeMessage = "Введите минимальное время доставки";

const optionalText = (schema: yup.StringSchema = trimmedTextSchema) =>
  schema.nullable().transform((value) => (value === "" ? null : value));

export const contactFields = {
  city: optionalText()
    .max(100, "До 100 символов")
    .matches(/\p{L}/u, { message: "Введите город", excludeEmptyString: true }),
  address: optionalText(optionalDeliveryAddressSchema),
  phone: optionalText().matches(USER_PHONE_PATTERN, {
    message: "Введите российский номер телефона",
    excludeEmptyString: true,
  }),
  addressComment: optionalText().max(500, "До 500 символов"),
};

const coordinate = (limit: number) =>
  yup
    .number()
    .strict()
    .min(-limit, "Некорректная координата")
    .max(limit, "Некорректная координата")
    .typeError("Некорректная координата")
    .required("Укажите координату");

const enabled = yup
  .boolean()
  .strict()
  .typeError("Укажите доступность")
  .required("Укажите доступность");
const paymentMessage = "Выберите хотя бы один способ оплаты";

export const orderSettingsFields = {
  coordinates: yup
    .tuple([coordinate(180), coordinate(90)])
    .strict()
    .typeError("Укажите долготу и широту")
    .nullable()
    .defined(),
  deliveryEnabled: enabled,
  pickupEnabled: enabled,
  paymentMethods: yup
    .array()
    .of(
      yup
        .mixed<PaymentMethod>()
        .oneOf(PAYMENT_METHODS, "Неизвестный способ оплаты")
        .required(paymentMessage)
    )
    .strict()
    .typeError(paymentMessage)
    .min(1, paymentMessage)
    .test("unique", "Способы оплаты не должны повторяться", hasUniqueIds)
    .required(paymentMessage),
};

export const restaurantPrimaryColorSchema = trimmedTextSchema
  .typeError(invalidColorMessage)
  .matches(RESTAURANT_PRIMARY_COLOR_PATTERN, {
    excludeEmptyString: true,
    message: invalidColorMessage,
  });

const time = yup
  .string()
  .typeError(timeMessage)
  .nonNullable(timeMessage)
  .default("")
  .matches(timePattern, {
    message: timeMessage,
    excludeEmptyString: true,
  })
  .when("closed", {
    is: false,
    then: (schema) => schema.required("Укажите время"),
  });

const workingDaySchema = yup
  .object({
    open: time,
    close: time.test(
      "different-times",
      "Укажите другое время закрытия",
      (close, { parent }) => parent.closed || !close || close !== parent.open
    ),
    closed: yup
      .boolean()
      .strict()
      .typeError(closedMessage)
      .required(closedMessage),
  })
  .typeError(dayMessage)
  .required(dayMessage);

export const workingHoursSchema = yup
  .array()
  .of(workingDaySchema)
  .typeError(weekMessage)
  .length(daysInWeek, weekMessage)
  .required(weekMessage);

export const hasShift = (day: WorkingDay) =>
  day?.closed === false &&
  timePattern.test(day.open) &&
  timePattern.test(day.close) &&
  day.open !== day.close;

export const scheduleFields = {
  workingHours: workingHoursSchema.test(
    "non-overlapping-shifts",
    "Открытие раньше окончания предыдущей смены",
    (week, { path, createError }) => {
      if (week?.length !== daysInWeek) return true;

      const errors: yup.ValidationError[] = [];
      for (const [index, day] of week.entries()) {
        const nextIndex = (index + 1) % daysInWeek;
        const next = week[nextIndex];
        if (
          hasShift(day) &&
          day.close < day.open &&
          hasShift(next) &&
          next.open < day.close
        ) {
          errors.push(createError({ path: `${path}[${nextIndex}].open` }));
        }
      }
      return errors.length ? new yup.ValidationError(errors) : true;
    }
  ),
  intervalMinutes: yup
    .number<DeliveryInterval>()
    .strict()
    .typeError(intervalMessage)
    .oneOf(DELIVERY_INTERVALS, intervalMessage)
    .required(intervalMessage),
  leadMinutes: yup
    .number()
    .strict()
    .typeError(leadTimeMessage)
    .integer("Укажите целое число минут")
    .min(0, "Время не может быть отрицательным")
    .max(2_147_483_647, "Слишком большое время доставки")
    .required(leadTimeMessage),
};
