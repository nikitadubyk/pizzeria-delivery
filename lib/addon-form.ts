import { getChangedFields } from "@/lib/changed-fields";
import type {
  AddonDto,
  CreateAddonRequest,
  UpdateAddonApiRequest,
} from "@/api-contracts";
import { toKopecks } from "@/lib/money";

export type AddonFormFields = Pick<AddonDto, "name" | "price" | "isAvailable">;
export type AddonSaveBaseline = Pick<AddonDto, "id"> & AddonFormFields;

export type AddonSaveRequest =
  { addonId?: never; data: CreateAddonRequest } | UpdateAddonApiRequest;

export function getAddonFormFields(values: AddonFormFields): AddonFormFields {
  return {
    name: values.name.trim(),
    price: toKopecks(values.price),
    isAvailable: values.isAvailable,
  };
}

export function getAddonSaveRequest(
  fields: AddonFormFields,
  baseline: AddonSaveBaseline | null
): AddonSaveRequest | null {
  if (!baseline) return { data: fields };

  const data = getChangedFields(fields, baseline);
  return data ? { addonId: baseline.id, data } : null;
}
