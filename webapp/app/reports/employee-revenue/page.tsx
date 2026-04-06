import { RevenueReport } from "@/components/reports/revenue-report"
import { PermissionGuard } from "@/components/auth/permission-guard"
import { ReportAccessDenied } from "@/components/reports/report-access-denied"
import { Permission } from "@/lib/auth/types"

export default function EmployeeRevenueReportPage() {
  return (
    <PermissionGuard permission={Permission.VIEW_REPORTS} fallback={<ReportAccessDenied />}>
      <RevenueReport />
    </PermissionGuard>
  )
}
