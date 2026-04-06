"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { endOfYear, format, parseISO, startOfYear } from "date-fns"
import { BarChart3, Download, Loader2, RefreshCcw } from "lucide-react"
import type { DateRange } from "react-day-picker"
import { Button } from "@/components/ui/button"
import { DateRangePicker } from "@/components/ui/date-range"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { useBranch } from "@/contexts/branch-context"
import { useGetBranchList } from "@/queries/branches"
import {
  useGetCommissionSummary,
  useGetEmployeeCommissionOrders,
  useGetEmployeeCommissionsInfinite,
} from "@/queries/commission-report"
import { exportCommissionReport, type EmployeeCommission } from "@/lib/api/commission-report"
import { formatCurrencyVND } from "@/lib/utils/currency"

const PAGE_SIZE = 15

const getDefaultDateRange = () => {
  const today = new Date()
  return {
    from: format(startOfYear(today), "yyyy-MM-dd"),
    to: format(endOfYear(today), "yyyy-MM-dd"),
  }
}

const formatChange = (value?: number | null) => {
  if (value == null) return "—"
  const prefix = value > 0 ? "+" : ""
  return `${prefix}${value.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%`
}

const formatDateTime = (value?: string | null) => {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return `${date.toLocaleDateString("vi-VN")} ${date.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  })}`
}

const getPaymentStatusClass = (value?: string | null) => {
  switch ((value || "").toLowerCase()) {
    case "đã thanh toán":
      return "bg-emerald-50 text-emerald-700 border-emerald-200"
    case "đã duyệt":
      return "bg-blue-50 text-blue-700 border-blue-200"
    case "chưa thanh toán":
      return "bg-amber-50 text-amber-700 border-amber-200"
    default:
      return "bg-slate-50 text-slate-600 border-slate-200"
  }
}

export function EmployeeCommissionReport() {
  const { selectedBranchId } = useBranch()
  const [branchFilter, setBranchFilter] = useState<string>(selectedBranchId ? String(selectedBranchId) : "all")
  const [fromDate, setFromDate] = useState(getDefaultDateRange().from)
  const [toDate, setToDate] = useState(getDefaultDateRange().to)
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeCommission | null>(null)
  const [isExporting, setIsExporting] = useState(false)
  const loadMoreRef = useRef<HTMLDivElement | null>(null)

  const {
    data: branchesData,
    hasNextPage: hasNextBranchPage,
    fetchNextPage: fetchNextBranchPage,
    isFetchingNextPage: isFetchingNextBranchPage,
  } = useGetBranchList({ page_size: 50 })

  useEffect(() => {
    if (hasNextBranchPage && !isFetchingNextBranchPage) {
      fetchNextBranchPage()
    }
  }, [fetchNextBranchPage, hasNextBranchPage, isFetchingNextBranchPage])

  const branches = useMemo(
    () =>
      branchesData?.pages.flatMap((page) =>
        page.items.map((branch) => ({
          id: branch.id,
          name: branch.branch_name ?? ("branchName" in branch ? branch.branchName ?? "" : ""),
        })),
      ) ?? [],
    [branchesData],
  )

  const baseParams = useMemo(
    () => ({
      branch_id: branchFilter === "all" ? undefined : Number(branchFilter),
      from_date: fromDate || undefined,
      to_date: toDate || undefined,
    }),
    [branchFilter, fromDate, toDate],
  )

  const summaryQuery = useGetCommissionSummary(baseParams)
  const employeeQuery = useGetEmployeeCommissionsInfinite({
    ...baseParams,
    page_size: PAGE_SIZE,
    sort_by: "TotalCommission",
    is_descending: true,
  })
  const employeeOrdersQuery = useGetEmployeeCommissionOrders(
    selectedEmployee?.employee_id,
    baseParams,
    Boolean(selectedEmployee?.employee_id),
  )

  const summary = summaryQuery.data?.items
  const employees = useMemo(
    () => employeeQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [employeeQuery.data],
  )
  const totalCount = employeeQuery.data?.pages[0]?.total_count ?? 0
  const displayedCount = employees.length
  const dateRangeValue = useMemo<DateRange | undefined>(() => {
    const from = fromDate ? parseISO(fromDate) : undefined
    const to = toDate ? parseISO(toDate) : undefined

    if (!from && !to) {
      return undefined
    }

    return { from, to }
  }, [fromDate, toDate])

  useEffect(() => {
    setSelectedEmployee(null)
  }, [branchFilter, fromDate, toDate])

  useEffect(() => {
    if (!loadMoreRef.current) return

    const element = loadMoreRef.current
    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries

        if (entry?.isIntersecting && employeeQuery.hasNextPage && !employeeQuery.isFetchingNextPage) {
          employeeQuery.fetchNextPage()
        }
      },
      {
        root: null,
        rootMargin: "900px 0px 900px 0px",
        threshold: 0,
      },
    )

    observer.observe(element)

    return () => observer.disconnect()
  }, [employeeQuery.fetchNextPage, employeeQuery.hasNextPage, employeeQuery.isFetchingNextPage])

  const handleDateRangeChange = (next?: DateRange) => {
    setFromDate(next?.from ? format(next.from, "yyyy-MM-dd") : "")
    setToDate(next?.to ? format(next.to, "yyyy-MM-dd") : "")
  }

  const renderLoadState = () => {
    if (employeeQuery.isLoading) {
      return (
        <div className="inline-flex items-center gap-2 text-slate-500">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Đang tải danh sách...
        </div>
      )
    }

    if (employeeQuery.isFetchingNextPage) {
      return (
        <div className="inline-flex items-center gap-2 text-slate-500">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Đang tải thêm nhân viên...
        </div>
      )
    }

    if (employeeQuery.hasNextPage) {
      return <span>Đã hiển thị {displayedCount.toLocaleString("vi-VN")} / {totalCount.toLocaleString("vi-VN")} nhân viên</span>
    }

    if (displayedCount > 0) {
      return <span>Đã hiển thị toàn bộ {totalCount.toLocaleString("vi-VN")} nhân viên</span>
    }

    return <span>Chưa có dữ liệu để hiển thị.</span>
  }

  const handleExport = async () => {
    try {
      setIsExporting(true)
      const blob = await exportCommissionReport({ ...baseParams, format: "excel" })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement("a")
      const fileName = [
        "bao-cao-hoa-hong-nhan-vien",
        fromDate || "tu-ngay",
        toDate || "den-ngay",
      ].join("_")

      link.href = url
      link.download = `${fileName}.xlsx`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } finally {
      setIsExporting(false)
    }
  }

  const handleReset = () => {
    const range = getDefaultDateRange()
    setBranchFilter(selectedBranchId ? String(selectedBranchId) : "all")
    setFromDate(range.from)
    setToDate(range.to)
  }

  return (
    <>
      <div className="min-h-screen bg-slate-50 px-2.5 py-1.5 md:px-3 md:py-2">
        <div className="mx-auto max-w-[1480px] space-y-1">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50/80 px-3 py-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cyan-600 text-white">
                  <BarChart3 className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <h1 className="text-base font-semibold text-slate-900">Báo cáo hoa hồng nhân viên</h1>
                </div>
              </div>

              <div className="ml-auto flex flex-wrap items-center gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5">
                    <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Chi nhánh</span>
                    <Select value={branchFilter} onValueChange={setBranchFilter}>
                      <SelectTrigger className="h-7 w-[104px] border-0 bg-transparent px-0 text-[13px] shadow-none focus:ring-0 focus:ring-offset-0">
                        <SelectValue placeholder="Tất cả chi nhánh" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tất cả chi nhánh</SelectItem>
                        {branches.map((branch) => (
                          <SelectItem key={branch.id} value={String(branch.id)}>
                            {branch.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <DateRangePicker
                    value={dateRangeValue}
                    onChange={handleDateRangeChange}
                    className="!flex"
                    buttonClassName="h-8 min-h-8 rounded-lg border-slate-200 px-2.5 text-[13px] font-normal shadow-none hover:bg-slate-50"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-600">
                    <span className="font-semibold uppercase tracking-wide text-slate-500">Tổng</span>
                    <span className="font-semibold text-slate-900">
                      {summaryQuery.isLoading ? "..." : formatCurrencyVND(summary?.total_commission ?? 0)}
                    </span>
                  </div>
                  <div className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-600">
                    <span className="font-semibold uppercase tracking-wide text-slate-500">NV</span>
                    <span className="font-semibold text-slate-900">
                      {summaryQuery.isLoading ? "..." : (summary?.total_employees ?? 0).toLocaleString("vi-VN")}
                    </span>
                  </div>
                  <div className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-600">
                    <span className="font-semibold uppercase tracking-wide text-slate-500">SP / DV</span>
                    <span className="font-medium text-slate-700">
                      {summaryQuery.isLoading
                        ? "..."
                        : `${formatCurrencyVND(summary?.product_commission ?? 0)} / ${formatCurrencyVND(summary?.service_commission ?? 0)}`}
                    </span>
                  </div>
                </div>

                <Button
                  variant="outline"
                  onClick={handleReset}
                  className="h-8 border-slate-200 bg-white px-3 text-xs text-slate-700 hover:bg-slate-100"
                >
                  <RefreshCcw className="mr-1.5 h-4 w-4" />
                  Mặc định
                </Button>
                <Button
                  onClick={handleExport}
                  disabled={isExporting}
                  className="h-8 bg-cyan-600 px-3 text-xs text-white hover:bg-cyan-700"
                >
                  {isExporting ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Download className="mr-1.5 h-4 w-4" />}
                  {isExporting ? "Đang xuất..." : "Xuất Excel"}
                </Button>
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col gap-1 border-b border-slate-200 bg-slate-50/70 px-3 py-1.5 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Danh sách hoa hồng nhân viên</h2>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-slate-600">
                  Tổng: {totalCount.toLocaleString("vi-VN")} nhân viên
                </span>
                <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-slate-600">
                  Biến động: {formatChange(summary?.total_change_percent)}
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-[1600px] text-[14px]">
                <thead className="bg-slate-50/90">
                  <tr className="border-b border-slate-200">
                    <th className="whitespace-nowrap px-3 py-1.5 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500">Nhân viên</th>
                    <th className="whitespace-nowrap px-3 py-1.5 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500">Nhóm / Chi nhánh</th>
                    <th className="whitespace-nowrap px-3 py-1.5 text-right text-[11px] font-semibold uppercase tracking-wide text-slate-500">Tổng hoa hồng</th>
                    <th className="whitespace-nowrap px-3 py-1.5 text-right text-[11px] font-semibold uppercase tracking-wide text-slate-500">Hoa hồng sản phẩm</th>
                    <th className="whitespace-nowrap px-3 py-1.5 text-right text-[11px] font-semibold uppercase tracking-wide text-slate-500">Hoa hồng dịch vụ</th>
                    <th className="whitespace-nowrap px-3 py-1.5 text-right text-[11px] font-semibold uppercase tracking-wide text-slate-500">Hoa hồng tư vấn</th>
                    <th className="whitespace-nowrap px-3 py-1.5 text-right text-[11px] font-semibold uppercase tracking-wide text-slate-500">Hoa hồng bán hàng</th>
                    <th className="whitespace-nowrap px-3 py-1.5 text-right text-[11px] font-semibold uppercase tracking-wide text-slate-500">Hoa hồng làm dịch vụ</th>
                    <th className="whitespace-nowrap px-3 py-1.5 text-right text-[11px] font-semibold uppercase tracking-wide text-slate-500">Hoa hồng giới thiệu</th>
                    <th className="whitespace-nowrap px-3 py-1.5 text-center text-[11px] font-semibold uppercase tracking-wide text-slate-500">Trạng thái thanh toán</th>
                    <th className="whitespace-nowrap px-3 py-1.5 text-right text-[11px] font-semibold uppercase tracking-wide text-slate-500">Số giao dịch</th>
                  </tr>
                </thead>
                <tbody>
                  {employeeQuery.isLoading ? (
                    <tr>
                      <td colSpan={11} className="px-4 py-8 text-center text-slate-500">
                        Đang tải báo cáo hoa hồng...
                      </td>
                    </tr>
                  ) : employees.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="px-4 py-8 text-center text-slate-500">
                        Không có dữ liệu hoa hồng trong kỳ đã chọn.
                      </td>
                    </tr>
                  ) : (
                    employees.map((employee, index) => (
                      <tr
                        key={`${employee.employee_id}-${index}`}
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelectedEmployee(employee)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault()
                            setSelectedEmployee(employee)
                          }
                        }}
                        className={`cursor-pointer border-b border-slate-100 transition-colors hover:bg-cyan-50 ${
                          index % 2 === 0 ? "bg-white" : "bg-slate-50/60"
                        }`}
                      >
                        <td className="px-3 py-2">
                          <div className="min-w-[164px]">
                            <div className="font-medium text-slate-900">{employee.employee_name}</div>
                            <div className="mt-0.5 font-mono text-[11px] text-slate-500">{employee.employee_code || "—"}</div>
                          </div>
                        </td>
                        <td className="px-3 py-2 text-slate-600">
                          <div className="min-w-[164px]">
                            <div>{employee.group_name || "—"}</div>
                            <div className="mt-0.5 text-[12px] text-slate-500">{employee.branch_name || "—"}</div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 text-right font-semibold text-slate-900">
                          {formatCurrencyVND(employee.total_commission)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 text-right text-slate-600">{formatCurrencyVND(employee.product_commission)}</td>
                        <td className="whitespace-nowrap px-3 py-2 text-right text-slate-600">{formatCurrencyVND(employee.service_commission)}</td>
                        <td className="whitespace-nowrap px-3 py-2 text-right text-slate-600">
                          {formatCurrencyVND(employee.breakdown.consulting_commission)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 text-right text-slate-600">
                          {formatCurrencyVND(employee.breakdown.sales_commission)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 text-right text-slate-600">
                          {formatCurrencyVND(employee.breakdown.service_commission)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 text-right text-slate-600">
                          {formatCurrencyVND(employee.breakdown.referral_commission)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 text-center">
                          <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[12px] font-medium ${getPaymentStatusClass(employee.payment_status)}`}>
                            {employee.payment_status || "N/A"}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 text-right text-slate-600">
                          {employee.transaction_count.toLocaleString("vi-VN")}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="border-t border-slate-200 px-3 py-2 text-[13px] text-slate-600">
              <div ref={loadMoreRef} className="h-1 w-full" />
              {renderLoadState()}
            </div>
          </div>
        </div>
      </div>

      <Sheet open={Boolean(selectedEmployee)} onOpenChange={(open) => !open && setSelectedEmployee(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
          <SheetHeader>
            <SheetTitle>{selectedEmployee ? `Chi tiết hoa hồng: ${selectedEmployee.employee_name}` : "Chi tiết hoa hồng"}</SheetTitle>
          </SheetHeader>

          {selectedEmployee ? (
            <div className="mt-6 space-y-4">
              <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-4">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Tổng hoa hồng</div>
                  <div className="mt-1 text-lg font-semibold text-slate-900">{formatCurrencyVND(selectedEmployee.total_commission)}</div>
                </div>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Số giao dịch</div>
                  <div className="mt-1 text-lg font-semibold text-slate-900">{selectedEmployee.transaction_count.toLocaleString("vi-VN")}</div>
                </div>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">SP / DV</div>
                  <div className="mt-1 text-sm font-medium text-slate-700">
                    {formatCurrencyVND(selectedEmployee.product_commission)} / {formatCurrencyVND(selectedEmployee.service_commission)}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Trạng thái</div>
                  <div className="mt-1">
                    <span className={`inline-flex rounded-full border px-2 py-1 text-xs font-medium ${getPaymentStatusClass(selectedEmployee.payment_status)}`}>
                      {selectedEmployee.payment_status || "N/A"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="border-b border-slate-200 px-4 py-3 text-sm font-semibold text-slate-900">
                  Đơn hàng tạo hoa hồng
                </div>

                <div className="divide-y divide-slate-100">
                  {employeeOrdersQuery.isLoading ? (
                    <div className="px-4 py-8 text-center text-sm text-slate-500">Đang tải đơn hàng...</div>
                  ) : (employeeOrdersQuery.data?.items ?? []).length === 0 ? (
                    <div className="px-4 py-8 text-center text-sm text-slate-500">Không có đơn hàng trong kỳ này.</div>
                  ) : (
                    employeeOrdersQuery.data?.items.map((order) => (
                      <div key={`${order.order_detail_id ?? order.order_id}-${order.order_code}`} className="px-4 py-4">
                        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                          <div>
                            <div className="text-sm font-semibold text-slate-900">{order.order_code}</div>
                            <div className="mt-1 text-sm text-slate-600">
                              {order.customer_name || "Khách lẻ"} • {order.branch_name || "—"}
                            </div>
                            <div className="mt-1 text-xs text-slate-500">{formatDateTime(order.transaction_date)}</div>
                            {order.item_summary ? (
                              <div className="mt-2 text-xs text-slate-500">Hạng mục: {order.item_summary}</div>
                            ) : null}
                          </div>

                          <div className="text-left md:text-right">
                            <div className="text-sm font-semibold text-slate-900">
                              {formatCurrencyVND(order.total_commission)}
                            </div>
                            <div className="mt-1 text-xs text-slate-500">Đơn hàng: {formatCurrencyVND(order.order_total)}</div>
                          </div>
                        </div>

                        <div className="mt-3 grid gap-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-600 md:grid-cols-4">
                          <div>Tư vấn: {formatCurrencyVND(order.breakdown.consulting_commission)}</div>
                          <div>Bán hàng: {formatCurrencyVND(order.breakdown.sales_commission)}</div>
                          <div>Làm dịch vụ: {formatCurrencyVND(order.breakdown.service_commission)}</div>
                          <div>Giới thiệu: {formatCurrencyVND(order.breakdown.referral_commission)}</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          ) : null}
        </SheetContent>
      </Sheet>
    </>
  )
}
