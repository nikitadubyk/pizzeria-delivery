import type { CostTotals } from "@/api-contracts/verification-costs";

export function getBilledKopecks({
  billableKopecks,
  unbilledKopecks,
}: CostTotals): number {
  return billableKopecks - unbilledKopecks;
}
