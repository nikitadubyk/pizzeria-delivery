import dayjs from "dayjs";
import "dayjs/locale/ru";
import type { DeliverySlot } from "@/lib/delivery-time";

const relativeDays = ["Сегодня", "Завтра"];

export function dateLabel(date: string, index: number) {
  const day = dayjs(date).locale("ru");
  const relative = relativeDays[index];
  const month = day.format("MMM").replace(/\.$/, "");
  const short = `${day.date()} ${month}`;
  return {
    title: relative ?? day.format("D"),
    subtitle: relative ? short : month,
    full: relative ?? short,
  };
}

export function timeLabel(slot: DeliverySlot, nearest: boolean) {
  const end = slot.end.format("HH:mm");
  return nearest
    ? `до ${end} (ближайшее)`
    : `${slot.start.format("HH:mm")} – ${end}`;
}
