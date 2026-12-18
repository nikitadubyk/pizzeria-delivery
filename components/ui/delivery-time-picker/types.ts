import type {
  DeliveryDay,
  DeliverySchedule,
  DeliverySlot,
} from "@/lib/delivery-time";

export type DeliveryTimePickerProps = {
  schedule: DeliverySchedule;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  error?: string;
};

export type DeliveryTimeOptionsProps = {
  day: DeliveryDay;
  nearest?: DeliverySlot;
  selected?: DeliverySlot;
  onSelect: (slot: DeliverySlot) => void;
};

export type DeliveryTimeDialogProps = DeliveryTimeOptionsProps & {
  opened: boolean;
  onClose: () => void;
  days: DeliveryDay[];
  onDayChange: (date: string) => void;
};
