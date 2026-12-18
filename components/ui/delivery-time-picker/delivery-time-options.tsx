import { cn } from "@/lib/class-names";
import type { DeliverySlot } from "@/lib/delivery-time";
import { Button } from "../button";
import { timeLabel } from "./labels";
import type { DeliveryTimeOptionsProps } from "./types";

export const quickButtonClass =
  "text-label h-auto min-h-11 rounded-xl px-1! py-1 shadow-none sm:px-4!";

function quickSlots(slots: DeliverySlot[], selected?: DeliverySlot) {
  const first = slots.slice(0, 3);
  if (!selected || first.includes(selected)) return first;
  return [...first.slice(0, -1), selected];
}

export function revealSelection(button: HTMLButtonElement | null) {
  button?.scrollIntoView({ block: "nearest", inline: "nearest" });
}

export const DeliveryTimeOptions = ({
  day,
  nearest,
  selected,
  onSelect,
  quick = false,
}: DeliveryTimeOptionsProps & { quick?: boolean }) => {
  const slots = quick ? quickSlots(day.slots, selected) : day.slots;

  return slots.map((slot) => {
    const active = selected === slot;
    return (
      <Button
        key={slot.start.valueOf()}
        type="button"
        classNames={{ label: "whitespace-normal" }}
        ref={!quick && active ? revealSelection : undefined}
        aria-pressed={active}
        variant={active ? "primary" : "muted"}
        className={cn(
          quick
            ? quickButtonClass
            : "text-body-sm h-auto min-h-12! rounded-xl px-1! py-1.5",
          !quick &&
            !active &&
            "bg-background border-border/60 shadow-text/5 shadow-md"
        )}
        onClick={() => onSelect(slot)}
      >
        {timeLabel(slot, slot === nearest)}
      </Button>
    );
  });
};
