import type { AddonDto } from "@/api-contracts";
import type { AddonFormFields, AddonSaveRequest } from "@/lib/addon-form";

export type AddonFormValues = AddonFormFields & {
  image: File | null;
  removeImageRevision: number | null;
};

export type AddonFormDialogProps = {
  addon: AddonDto | null;
  opened: boolean;
  onClose: () => void;
  onCreated: () => void;
  onSave: (request: AddonSaveRequest) => Promise<AddonDto | null>;
  isSaving: boolean;
};
