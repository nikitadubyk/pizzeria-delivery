import dayjs, { type Dayjs } from "dayjs";
import timezone from "dayjs/plugin/timezone";
import utc from "dayjs/plugin/utc";
import type {
  DeliveryDay,
  DeliverySchedule,
  DeliveryShift,
  DeliverySlot,
} from "./types";

dayjs.extend(utc);
dayjs.extend(timezone);

export type { DeliveryDay, DeliverySchedule, DeliverySlot } from "./types";

export const deliveryTimeUnavailable = "Выберите другое время доставки";
const deliveryDayCount = 8;
const defaultInterval = 15;
const dateFormat = "YYYY-MM-DD";
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

export function deliveryCutoff(leadMinutes = 0, now = dayjs()) {
  return now.add(leadMinutes, "minute").valueOf();
}

function scheduleDates(
  {
    timeZone,
    intervalMinutes = defaultInterval,
    leadMinutes = 0,
  }: DeliverySchedule,
  now: Dayjs,
  selected?: Dayjs
) {
  if (
    !Number.isInteger(intervalMinutes) ||
    intervalMinutes <= 0 ||
    !Number.isInteger(leadMinutes) ||
    leadMinutes < 0 ||
    !timeZone
  ) {
    return [];
  }

  let today: Dayjs;
  try {
    today = now.tz(timeZone);
  } catch (error) {
    if (error instanceof RangeError) return [];
    throw error;
  }

  const dates = Array.from({ length: deliveryDayCount }, (_, index) =>
    today.add(index, "day")
  );
  if (!selected) return dates;
  const selectedDate = selected.tz(timeZone).format(dateFormat);
  return dates.filter((day) => day.format(dateFormat) === selectedDate);
}

function shiftSlots(
  day: Dayjs,
  { open, close }: DeliveryShift,
  { timeZone, intervalMinutes = defaultInterval }: DeliverySchedule,
  cutoff: number
): DeliverySlot[] {
  if (!timePattern.test(open) || open === close) return [];
  if (close !== "24:00" && !timePattern.test(close)) return [];

  const lastDay = close < open || close === "24:00" ? day.add(1, "day") : day;
  const closeTime = close === "24:00" ? "00:00" : close;
  const from = dayjs.tz(`${day.format(dateFormat)} ${open}`, timeZone);
  const until = dayjs.tz(
    `${lastDay.format(dateFormat)} ${closeTime}`,
    timeZone
  );
  const offsetChanges = from.utcOffset() !== until.utcOffset();
  const slots: DeliverySlot[] = [];

  const count = Math.floor(until.diff(from, "minute") / intervalMinutes);
  for (let index = 0; index < count; index++) {
    const start = from.add(index * intervalMinutes, "minute");
    if (start.valueOf() <= cutoff) continue;
    const end = start.add(intervalMinutes, "minute");
    slots.push(
      offsetChanges
        ? { start: start.tz(timeZone), end: end.tz(timeZone) }
        : { start, end }
    );
  }
  return slots;
}

export function getDeliveryDays(
  schedule: DeliverySchedule,
  now: Dayjs = dayjs(),
  selected?: Dayjs
): DeliveryDay[] {
  const dates = scheduleDates(schedule, now, selected);
  if (!dates.length) return [];

  const slotsByDate = new Map<string, Map<number, DeliverySlot>>();
  for (const date of dates) slotsByDate.set(date.format(dateFormat), new Map());
  const cutoff = deliveryCutoff(schedule.leadMinutes, now);
  function addShift(day: Dayjs, shift: DeliveryShift) {
    for (const slot of shiftSlots(day, shift, schedule, cutoff)) {
      const date = slot.start.format(dateFormat);
      slotsByDate.get(date)?.set(slot.start.valueOf(), slot);
    }
  }

  const previous = dates[0].subtract(1, "day");
  for (const shift of schedule.hours[previous.day()] ?? []) {
    if (shift.close < shift.open) addShift(previous, shift);
  }
  for (const day of dates) {
    for (const shift of schedule.hours[day.day()] ?? []) addShift(day, shift);
  }

  return Array.from(slotsByDate, ([date, slots]) => ({
    date,
    slots: [...slots.values()].sort((a, b) => a.start.diff(b.start)),
  }));
}

export function isDeliveryTimeAvailable(
  schedule: DeliverySchedule,
  value: string
) {
  const now = dayjs();
  const start = dayjs(value);
  if (
    !start.isValid() ||
    start.valueOf() <= deliveryCutoff(schedule.leadMinutes, now)
  )
    return false;
  const days = getDeliveryDays(schedule, now, start);
  return !!findDeliverySlot(days, value);
}

export function findDeliverySlot(days: DeliveryDay[], value: string) {
  for (const day of days) {
    const slot = day.slots.find(({ start }) => start.toISOString() === value);
    if (slot) return { day, slot };
  }
}
