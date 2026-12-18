import { cn } from "@/lib/class-names";
import { Button } from "../button";
import { Dialog } from "../dialog";
import { DeliveryTimeOptions, revealSelection } from "./delivery-time-options";
import { dateLabel } from "./labels";
import type { DeliveryTimeDialogProps } from "./types";

export const DeliveryTimeDialog = ({
  opened,
  onClose,
  days,
  day,
  onDayChange,
  ...options
}: DeliveryTimeDialogProps) => (
  <Dialog
    opened={opened}
    onClose={onClose}
    title="Дата доставки"
    variant="plain"
    withinPortal={false}
    size="34.5rem"
  >
    <div
      role="group"
      aria-label="Дата доставки"
      className="flex [scrollbar-width:thin] gap-2 overflow-x-auto px-1 pt-3 pb-2"
    >
      {days.map(({ date, slots }, index) => {
        const label = dateLabel(date, index);
        const active = day.date === date;
        return (
          <Button
            type="button"
            key={date}
            ref={active ? revealSelection : undefined}
            aria-pressed={active}
            disabled={!slots.length}
            variant={active ? "primary" : "muted"}
            className="h-12 min-w-11 shrink-0 rounded-xl px-2! shadow-none"
            onClick={() => onDayChange(date)}
          >
            <span className="grid justify-items-center">
              <span className="text-label">{label.title}</span>
              <span className={cn("text-caption", !active && "text-muted")}>
                {label.subtitle}
              </span>
            </span>
          </Button>
        );
      })}
    </div>
    <h3 className="text-h4 mt-4 mb-3">Время доставки</h3>
    <div
      role="group"
      aria-label="Время доставки"
      key={day.date}
      className="grid max-h-[clamp(7rem,calc(100dvh-16rem),28rem)] [scrollbar-width:thin] grid-cols-2 gap-3 overflow-y-auto overscroll-contain p-1 sm:gap-4"
    >
      <DeliveryTimeOptions day={day} {...options} />
    </div>
  </Dialog>
);
