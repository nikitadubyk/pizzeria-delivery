import { AdminPageWrapper } from "../admin-page-wrapper";
import { CostReportPanel } from "./cost-report-panel";

export default function VerificationCostsPage() {
  return (
    <AdminPageWrapper className="grid-rows-[minmax(0,1fr)] overflow-y-auto">
      <CostReportPanel />
    </AdminPageWrapper>
  );
}
