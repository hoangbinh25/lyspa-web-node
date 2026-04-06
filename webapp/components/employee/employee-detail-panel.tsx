"use client"

import type { ReactNode } from "react"
import {
  X,
  Pause,
  Save,
  Building2,
  CalendarDays,
  FileText,
  IdCard,
  Mail,
  MapPin,
  Phone,
  UserCircle2,
} from "lucide-react"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import type { IEmployeeListItem } from "@/lib/api/employee"
import { EmployeeStatus, getEmployeeStatusLabel } from "@/lib/types/enum"

const formatDisplayDate = (value?: string | null) => {
  if (!value) return "Chưa cập nhật"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "Chưa cập nhật"

  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date)
}

const normalizeEmployeeStatus = (status?: number | null) => {
  return status === EmployeeStatus.Absence ? EmployeeStatus.Working : status
}

interface EmployeeDetailPanelProps {
  employee: IEmployeeListItem | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onEdit?: (employee: IEmployeeListItem) => void
  onDeactivate?: (employee: IEmployeeListItem) => void
  isUpdating?: boolean
}

const getEmployeeInitial = (fullName?: string | null) => {
  return fullName?.trim()?.charAt(0)?.toUpperCase() || "N"
}

function EmployeeDetailSection({
  icon,
  title,
  children,
}: {
  icon: ReactNode
  title: string
  children: ReactNode
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white">
      <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
          {icon}
        </div>
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      </div>
      <div className="px-4 py-2">{children}</div>
    </section>
  )
}

function EmployeeDetailRow({
  label,
  value,
}: {
  label: string
  value: ReactNode
}) {
  return (
    <div className="grid grid-cols-[132px_minmax(0,1fr)] gap-3 border-b border-slate-100 py-2.5 last:border-b-0">
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <div className="min-w-0 text-sm font-medium text-slate-900 break-words">{value}</div>
    </div>
  )
}

export function EmployeeDetailPanel({
  employee,
  open,
  onOpenChange,
  onEdit,
  onDeactivate,
  isUpdating = false,
}: EmployeeDetailPanelProps) {
  if (!employee) return null

  const primaryBranch = employee.branch_name || employee.branches?.[0]?.branch_name || "Chưa cập nhật"
  const branchAddress = employee.branches?.[0]?.address || "Chưa cập nhật"
  const workingBranches = employee.branches?.map((branch) => branch.branch_name).filter(Boolean) || []
  const startedDateLabel = formatDisplayDate(employee.started_date)
  const normalizedStatus = normalizeEmployeeStatus(employee.employee_status)
  const statusText = getEmployeeStatusLabel(normalizedStatus)
  const accountStatusText = employee.is_active ? "Hoạt động" : "Ngưng hoạt động"
  const employeeAddress =
    [
      employee.address_line,
      employee.ward,
      employee.district,
      employee.city,
    ]
      .filter((value) => typeof value === "string" && value.trim().length > 0)
      .join(", ") || "Chưa cập nhật"
  const statusBadgeColor = !employee.is_active
    ? "border-slate-200 bg-slate-100 text-slate-700"
    : normalizedStatus === EmployeeStatus.Resigned
        ? "border-rose-200 bg-rose-50 text-rose-700"
        : "border-emerald-200 bg-emerald-50 text-emerald-700"
  const isDeactivated = !employee.is_active || normalizedStatus === EmployeeStatus.Resigned

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-y-auto p-0 sm:max-w-[920px]">
        <SheetHeader className="sr-only">
          <SheetTitle>{`Chi tiết nhân viên ${employee.full_name || employee.code || ""}`}</SheetTitle>
        </SheetHeader>
        <div className="sticky top-0 z-10 border-b border-slate-200 bg-gradient-to-r from-slate-900 via-blue-900 to-indigo-900 px-6 py-5 text-white">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex items-center gap-4">
              <Avatar className="h-20 w-20 border-4 border-white/15">
                <AvatarImage src={employee.avatar || "/placeholder-user.jpg"} />
                <AvatarFallback className="bg-white/10 text-2xl font-bold text-white">
                  {getEmployeeInitial(employee.full_name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-2xl font-bold">{employee.full_name || "N/A"}</h2>
                  <Badge variant="outline" className={`border ${statusBadgeColor}`}>
                    {statusText}
                  </Badge>
                </div>
                <div className="mt-2 flex flex-wrap gap-2 text-sm text-blue-100">
                  <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1">
                    Mã: {employee.code ?? "—"}
                  </span>
                  <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1">
                    Chức danh: {employee.position_name || "Chưa cập nhật"}
                  </span>
                  <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1">
                    Chi nhánh: {primaryBranch}
                  </span>
                </div>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onOpenChange(false)}
              className="text-white hover:bg-white/10"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
        </div>

        <div className="p-6">
          <Tabs defaultValue="info" className="w-full">
            <TabsList className="grid h-10 w-full grid-cols-3 rounded-xl bg-slate-100 p-1">
              <TabsTrigger
                value="info"
                className="rounded-lg text-sm font-medium data-[state=active]:bg-white data-[state=active]:text-slate-900 data-[state=active]:shadow-sm"
              >
                Thông tin
              </TabsTrigger>
              <TabsTrigger
                value="schedule"
                className="rounded-lg text-sm font-medium data-[state=active]:bg-white data-[state=active]:text-slate-900 data-[state=active]:shadow-sm"
              >
                Lịch làm việc
              </TabsTrigger>
              <TabsTrigger
                value="salary"
                className="rounded-lg text-sm font-medium data-[state=active]:bg-white data-[state=active]:text-slate-900 data-[state=active]:shadow-sm"
              >
                Thiết lập lương
              </TabsTrigger>
            </TabsList>

            <TabsContent value="info" className="mt-5 space-y-4">
              <div className="grid gap-3 md:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="text-xs font-medium uppercase tracking-[0.08em] text-slate-500">
                    Số điện thoại
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {employee.phone_number || "Chưa cập nhật"}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="text-xs font-medium uppercase tracking-[0.08em] text-slate-500">
                    Email
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {employee.email || "Chưa cập nhật"}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="text-xs font-medium uppercase tracking-[0.08em] text-slate-500">
                    Chi nhánh chính
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{primaryBranch}</p>
                </div>
              </div>

              <div className="grid gap-4 xl:grid-cols-2">
                <EmployeeDetailSection
                  icon={<UserCircle2 className="h-4 w-4" />}
                  title="Hồ sơ nhân viên"
                >
                  <EmployeeDetailRow label="Mã nhân viên" value={employee.code ?? "Chưa cập nhật"} />
                  <EmployeeDetailRow label="Họ tên" value={employee.full_name || "Chưa cập nhật"} />
                  <EmployeeDetailRow
                    label="Trạng thái làm việc"
                    value={
                      <Badge variant="outline" className={`border ${statusBadgeColor}`}>
                        {statusText}
                      </Badge>
                    }
                  />
                  <EmployeeDetailRow
                    label="Tình trạng tài khoản"
                    value={
                      <Badge
                        variant="outline"
                        className={
                          employee.is_active
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-rose-200 bg-rose-50 text-rose-700"
                        }
                      >
                        {accountStatusText}
                      </Badge>
                    }
                  />
                  <EmployeeDetailRow label="Chức danh" value={employee.position_name || "Chưa cập nhật"} />
                  <EmployeeDetailRow label="Ngày bắt đầu" value={startedDateLabel} />
                  <EmployeeDetailRow label="Số CMND/CCCD" value={employee.id_number || "Chưa cập nhật"} />
                </EmployeeDetailSection>

                <EmployeeDetailSection
                  icon={<Phone className="h-4 w-4" />}
                  title="Liên hệ và địa chỉ"
                >
                  <EmployeeDetailRow label="Số điện thoại" value={employee.phone_number || "Chưa cập nhật"} />
                  <EmployeeDetailRow
                    label="Email"
                    value={
                      <span className="inline-flex items-center gap-2">
                        <Mail className="h-3.5 w-3.5 text-slate-400" />
                        {employee.email || "Chưa cập nhật"}
                      </span>
                    }
                  />
                  <EmployeeDetailRow
                    label="Địa chỉ liên hệ"
                    value={
                      <span className="inline-flex items-start gap-2">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span>{employeeAddress}</span>
                      </span>
                    }
                  />
                  <EmployeeDetailRow label="Facebook" value="Chưa cập nhật" />
                  <EmployeeDetailRow label="Ghi chú" value={employee.note || "Chưa có ghi chú"} />
                </EmployeeDetailSection>

                <EmployeeDetailSection
                  icon={<Building2 className="h-4 w-4" />}
                  title="Thông tin chi nhánh"
                >
                  <EmployeeDetailRow label="Chi nhánh chính" value={primaryBranch} />
                  <EmployeeDetailRow label="Chi nhánh trả lương" value={primaryBranch} />
                  <EmployeeDetailRow
                    label="Chi nhánh làm việc"
                    value={
                      workingBranches.length ? (
                        <div className="flex flex-wrap gap-1.5">
                          {workingBranches.map((branch) => (
                            <Badge
                              key={branch}
                              variant="outline"
                              className="border-blue-200 bg-blue-50 text-blue-700"
                            >
                              {branch}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        "Chưa cập nhật"
                      )
                    }
                  />
                  <EmployeeDetailRow
                    label="Địa chỉ chi nhánh"
                    value={
                      <span className="inline-flex items-start gap-2">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span>{branchAddress}</span>
                      </span>
                    }
                  />
                </EmployeeDetailSection>

                <EmployeeDetailSection
                  icon={<FileText className="h-4 w-4" />}
                  title="Tóm tắt nhanh"
                >
                  <EmployeeDetailRow
                    label="Mã + chức danh"
                    value={`${employee.code ?? "—"} • ${employee.position_name || "Chưa cập nhật"}`}
                  />
                  <EmployeeDetailRow
                    label="Làm việc từ"
                    value={
                      <span className="inline-flex items-center gap-2">
                        <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                        {startedDateLabel}
                      </span>
                    }
                  />
                  <EmployeeDetailRow
                    label="Giấy tờ"
                    value={
                      <span className="inline-flex items-center gap-2">
                        <IdCard className="h-3.5 w-3.5 text-slate-400" />
                        {employee.id_number || "Chưa cập nhật"}
                      </span>
                    }
                  />
                  <EmployeeDetailRow
                    label="Kênh liên hệ"
                    value={
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant="outline" className="border-slate-200 bg-slate-50 text-slate-700">
                          <Phone className="mr-1 h-3 w-3" />
                          {employee.phone_number || "N/A"}
                        </Badge>
                        <Badge variant="outline" className="border-slate-200 bg-slate-50 text-slate-700">
                          <Mail className="mr-1 h-3 w-3" />
                          {employee.email || "Chưa cập nhật"}
                        </Badge>
                      </div>
                    }
                  />
                </EmployeeDetailSection>
              </div>
            </TabsContent>

            <TabsContent value="schedule" className="mt-5">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-8">
                <p className="text-center text-slate-600">Lịch làm việc sẽ được cập nhật sau</p>
              </div>
            </TabsContent>

            <TabsContent value="salary" className="mt-5">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-8">
                <p className="text-center text-slate-600">Thiết lập lương sẽ được cập nhật sau</p>
              </div>
            </TabsContent>
          </Tabs>

          <div className="flex justify-end gap-3 mt-6 pt-6 border-t">
            <Button
              variant="outline"
              disabled={isUpdating || isDeactivated}
              onClick={() => onDeactivate?.(employee)}
              className="border-red-200 bg-transparent text-red-600 hover:bg-red-50 disabled:border-slate-200 disabled:text-slate-400"
            >
              <Pause className="h-4 w-4 mr-2" />
              {isDeactivated ? "Đã ngưng làm việc" : "Ngưng làm việc"}
            </Button>
            <Button
              onClick={() => onEdit?.(employee)}
              disabled={isUpdating}
              className="bg-blue-600 text-white shadow-sm hover:bg-blue-700"
            >
              <Save className="h-4 w-4 mr-2" />
              {isUpdating ? "Đang cập nhật..." : "Cập nhật"}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
