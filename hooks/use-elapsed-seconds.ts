"use client";

import dayjs, { type Dayjs } from "dayjs";
import { useEffect, useState } from "react";

export function useElapsedSeconds(start: Dayjs | null, enabled = true) {
  const [now, setNow] = useState(() => dayjs());
  useEffect(() => {
    if (!start || !enabled) return;
    const tick = () => setNow(dayjs());
    const initial = setTimeout(tick, 0);
    const interval = setInterval(tick, 1000);
    return () => {
      clearTimeout(initial);
      clearInterval(interval);
    };
  }, [start, enabled]);
  return start ? Math.max(0, now.diff(start, "second")) : 0;
}
