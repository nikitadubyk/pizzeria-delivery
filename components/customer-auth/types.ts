import type { Dayjs } from "dayjs";
import type { Challenge } from "@/api-contracts/customer-auth";
import type { ApiErrorDetails } from "@/store/api/error";

export type CustomerAuthDialogProps = {
  opened: boolean;
  onClose: () => void;
  onSuccess: () => void;
};
export type ActiveChallenge = Challenge & { receivedAt: Dayjs };
export type AuthValues = { phone: string; code: string };
export type StepProps = {
  error: ApiErrorDetails | null;
  busy: boolean;
  onEdit: () => void;
};
export type CodeStepProps = StepProps & {
  challenge: ActiveChallenge;
  opened: boolean;
  onResend: () => void;
  onChangePhone: () => void;
};
