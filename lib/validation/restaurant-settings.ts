import * as yup from "yup";

import {
  DELIVERY_INTERVALS,
  RESTAURANT_PRIMARY_COLOR_PATTERN,
  type DeliveryInterval,
  type WorkingDay,
} from "@/api-contracts/restaurant-settings";
import { daysInWeek, timePattern } from "@/lib/delivery-time";

const invalidColorMessage = "Введите цвет в формате #RRGGBB";
const weekMessage = "Укажите график на все дни недели";
const dayMessage = "Укажите график работы на день";
const timeMessage = "Введите время в формате ЧЧ:ММ";
const closedMessage = "Укажите, выходной ли это";
const intervalMessage = "Выберите интервал доставки";
const leadTimeMessage = "Введите минимальное время доставки";

export const restaurantPrimaryColorSchema = yup
  .string()
  .typeError(invalidColorMessage)
  .transform((value: unknown) =>
    typeof value === "string" ? value.trim() : value
  )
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
