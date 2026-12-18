import dayjs from "dayjs";
import { useMemo, useSyncExternalStore } from "react";
import { getDeliveryDays, type DeliverySchedule } from "@/lib/delivery-time";

const minute = 60_000;
const currentMinute = () => Math.floor(Date.now() / minute) * minute;

function subscribe(refresh: () => void) {
  let timer: ReturnType<typeof setTimeout>;
  function tick() {
    clearTimeout(timer);
    refresh();
    timer = setTimeout(tick, minute - (Date.now() % minute));
  }
  tick();
  document.addEventListener("visibilitychange", tick);
  return () => {
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", tick);
  };
}

export function useDeliveryDays(schedule: DeliverySchedule) {
  const now = useSyncExternalStore(subscribe, currentMinute, () => null);
  return useMemo(
    () => (now === null ? null : getDeliveryDays(schedule, dayjs(now))),
    [schedule, now]
  );
}
