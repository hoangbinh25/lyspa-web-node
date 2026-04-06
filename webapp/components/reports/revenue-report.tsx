"use client"

import { useEffect, useMemo, useState, type ReactNode } from "react"
import * as XLSX from "xlsx"
import { format, subDays } from "date-fns"
import type { DateRange } from "react-day-picker"
import {
  BarChart3,
  ChevronDown,
  ClipboardList,
  FileSpreadsheet,
  Loader2,
  MessageSquare,
  Package,
  RefreshCcw,
  ShoppingBag,
  Ticket,
  TriangleAlert,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { DateRangePicker } from "@/components/ui/date-range"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { useAuth } from "@/contexts/auth-context"
import { useBranch } from "@/contexts/branch-context"
import { useGetBranchList } from "@/queries/branches"
import { useGetEmployeeRevenueDetail, useGetEmployeeRevenueReport } from "@/queries/revenue-dashboard"
import type { IRevenueEmployeeDetailItem, IRevenueEmployeeReportRow } from "@/lib/api/revenue-dashboard"
import { Permission } from "@/lib/auth/types"
import { formatCurrencyVND } from "@/lib/utils/currency"

type SortKey =
  | "employee_name"
  | "service_count"
  | "service_revenue"
  | "product_count"
  | "product_revenue"
  | "voucher_count"
  | "voucher_revenue"
  | "consulting_count"
  | "consulting_revenue"
  | "total_revenue"

type SortDirection = "asc" | "desc"
type DetailSectionKey = "orders" | "services" | "products" | "vouchers" | "consulting"
type RevenueOrderSummary = {
  order_id: number
  order_code: string
  transaction_date: string
  customer_name: string
  branch_name: string
  item_count: number
  qty_total: number
  revenue: number
  summaries: string[]
}

const DEFAULT_EXPANDED_SECTIONS: Record<DetailSectionKey, boolean> = {
  orders: true,
  services: true,
  products: false,
  vouchers: false,
  consulting: false,
}

const DEFAULT_DATE_RANGE = (): DateRange => {
  const today = new Date()
  return {
    from: subDays(today, 29),
    to: today,
  }
}

const HEADER_CELL_CLASS =
  "border-b border-slate-200 bg-slate-50/90 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500 first:pl-3.5 last:pr-3.5"

const BODY_CELL_CLASS =
  "border-b border-slate-100 px-3 py-1.5 text-[13px] leading-5 text-slate-600 first:pl-3.5 last:pr-3.5"

function getBranchLabel(branch: any) {
  return branch?.branch_name ?? branch?.branchName ?? ""
}

function formatCount(value: number) {
  return value.toLocaleString("vi-VN")
}

function formatDateTimeLabel(value?: string) {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"

  return `${date.toLocaleDateString("vi-VN")} ${date.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  })}`
}

function getSortValue(row: IRevenueEmployeeReportRow, key: SortKey) {
  switch (key) {
    case "employee_name":
      return row.employee_name
    case "service_count":
      return row.service_count
    case "service_revenue":
      return row.service_revenue
    case "product_count":
      return row.product_count
    case "product_revenue":
      return row.product_revenue
    case "voucher_count":
      return row.voucher_count
    case "voucher_revenue":
      return row.voucher_revenue
    case "consulting_count":
      return row.consulting_count
    case "consulting_revenue":
      return row.consulting_revenue
    case "total_revenue":
      return row.total_revenue
  }
}

function SortIndicator({ active, direction }: { active: boolean; direction: SortDirection }) {
  if (!active) {
    return (
      <span className="ml-1 inline-flex flex-col leading-[8px] text-[9px] text-[#d8dde5]">
        <span>▲</span>
        <span>▼</span>
      </span>
    )
  }

  return (
    <span className="ml-1 inline-flex flex-col leading-[8px] text-[9px]">
      <span className={direction === "asc" ? "text-[#7a8088]" : "text-[#d8dde5]"}>▲</span>
      <span className={direction === "desc" ? "text-[#7a8088]" : "text-[#d8dde5]"}>▼</span>
    </span>
  )
}

function SortHeader({
  label,
  sortKey,
  activeKey,
  direction,
  onSort,
  align = "center",
}: {
  label: string
  sortKey: SortKey
  activeKey: SortKey
  direction: SortDirection
  onSort: (key: SortKey) => void
  align?: "left" | "center"
}) {
  return (
    <th className={HEADER_CELL_CLASS}>
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={`flex w-full items-center gap-1 ${
          align === "left" ? "justify-start text-left" : "justify-center text-center"
        }`}
      >
        <span className="whitespace-nowrap transition-colors hover:text-slate-800">{label}</span>
        <SortIndicator active={activeKey === sortKey} direction={direction} />
      </button>
    </th>
  )
}

function RevenueMetricCard({
  label,
  count,
  revenue,
}: {
  label: string
  count: number
  revenue: number
}) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</div>
      <div className="mt-1 flex items-center justify-between gap-3">
        <div className="text-[15px] font-semibold text-slate-900">{formatCurrencyVND(revenue)}</div>
        <div className="text-xs text-slate-500">{formatCount(count)} lượt</div>
      </div>
    </div>
  )
}

function RevenueSectionCard({
  icon,
  title,
  summary,
  open,
  onOpenChange,
  children,
}: {
  icon: ReactNode
  title: string
  summary: string
  open: boolean
  onOpenChange: (open: boolean) => void
  children: ReactNode
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <Collapsible open={open} onOpenChange={onOpenChange}>
        <CollapsibleTrigger asChild>
          <button
            type="button"
            className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                {icon}
              </div>
              <div className="min-w-0">
                <div className="text-[15px] font-semibold text-slate-900">{title}</div>
                <div className="text-xs text-slate-500">{summary}</div>
              </div>
            </div>

            <ChevronDown
              className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`}
            />
          </button>
        </CollapsibleTrigger>
        <CollapsibleContent className="border-t border-slate-100 bg-slate-50">
          {children}
        </CollapsibleContent>
      </Collapsible>
    </div>
  )
}

function RevenueSectionState({ children }: { children: ReactNode }) {
  return <div className="px-4 py-5 text-sm text-slate-500">{children}</div>
}

function RevenueOrderList({
  orders,
  emptyText,
}: {
  orders: RevenueOrderSummary[]
  emptyText: string
}) {
  if (orders.length === 0) {
    return <RevenueSectionState>{emptyText}</RevenueSectionState>
  }

  return (
    <div className="divide-y divide-slate-100">
      {orders.map((order) => (
        <div key={order.order_id} className="flex items-start justify-between gap-3 px-4 py-2.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <div className="text-sm font-medium text-slate-900">{order.order_code}</div>
              <span className="rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] text-slate-600">
                {formatDateTimeLabel(order.transaction_date)}
              </span>
            </div>
            <div className="mt-1 text-[13px] text-slate-500">
              {order.customer_name || "Khách lẻ"} • {order.branch_name || "Chưa cập nhật"}
            </div>
            <div className="mt-1 text-xs text-slate-400">
              {formatCount(order.item_count)} mục • SL {formatCount(order.qty_total)}
              {order.summaries.length > 0 ? ` • ${order.summaries.join(", ")}` : ""}
            </div>
          </div>

          <div className="shrink-0 text-right">
            <div className="text-[15px] font-semibold text-slate-900">{formatCurrencyVND(order.revenue)}</div>
          </div>
        </div>
      ))}
    </div>
  )
}

function RevenueDetailList({
  items,
  emptyText,
  showItemType,
}: {
  items: IRevenueEmployeeDetailItem[]
  emptyText: string
  showItemType?: boolean
}) {
  if (items.length === 0) {
    return <RevenueSectionState>{emptyText}</RevenueSectionState>
  }

  return (
    <div className="divide-y divide-slate-100">
      {items.map((item) => (
        <div key={`${item.order_item_id}-${item.role_text}-${item.item_name}`} className="flex items-start justify-between gap-3 px-4 py-2.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <div className="text-sm font-medium text-slate-900">{item.item_name}</div>
              <span className="rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] text-slate-600">
                {item.order_code}
              </span>
              {showItemType ? (
                <span className="rounded-md border border-sky-200 bg-sky-50 px-1.5 py-0.5 text-[11px] text-sky-700">
                  {item.item_type_text}
                </span>
              ) : null}
            </div>
            <div className="mt-1 text-[13px] text-slate-500">
              {(item.customer_name || "Khách lẻ") + " • " + (item.branch_name || "Chưa cập nhật")}
            </div>
            <div className="mt-1 text-xs text-slate-400">
              {formatDateTimeLabel(item.transaction_date)} • SL {formatCount(item.qty)}
            </div>
          </div>

          <div className="shrink-0 text-right">
            <div className="text-[15px] font-semibold text-slate-900">{formatCurrencyVND(item.revenue)}</div>
          </div>
        </div>
      ))}
    </div>
  )
}

export function RevenueReport() {
  const { hasAnyPermission } = useAuth()
  const { selectedBranchId } = useBranch()
  const [branchId, setBranchId] = useState<number | null>(selectedBranchId ?? null)
  const [dateRange, setDateRange] = useState<DateRange>(DEFAULT_DATE_RANGE)
  const [sortKey, setSortKey] = useState<SortKey>("employee_name")
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc")
  const [selectedEmployee, setSelectedEmployee] = useState<IRevenueEmployeeReportRow | null>(null)
  const [expandedSections, setExpandedSections] = useState(DEFAULT_EXPANDED_SECTIONS)
  const canViewRevenueReport = hasAnyPermission([Permission.VIEW_REPORTS])

  const branchesQuery = useGetBranchList({ page_size: 50 }, { enabled: canViewRevenueReport })

  useEffect(() => {
    if (branchesQuery.hasNextPage && !branchesQuery.isFetchingNextPage) {
      branchesQuery.fetchNextPage()
    }
  }, [branchesQuery.fetchNextPage, branchesQuery.hasNextPage, branchesQuery.isFetchingNextPage])

  const branches = useMemo(() => {
    const map = new Map<number, { id: number; name: string }>()

    for (const page of branchesQuery.data?.pages ?? []) {
      for (const branch of page.items ?? []) {
        if (!branch?.id || map.has(branch.id)) continue
        map.set(branch.id, {
          id: branch.id,
          name: getBranchLabel(branch) || `Chi nhánh #${branch.id}`,
        })
      }
    }

    return Array.from(map.values())
  }, [branchesQuery.data])

  useEffect(() => {
    if (branches.length === 0) return

    if (branchId && branches.some((branch) => branch.id === branchId)) {
      return
    }

    if (selectedBranchId && branches.some((branch) => branch.id === selectedBranchId)) {
      setBranchId(selectedBranchId)
      return
    }

    setBranchId(branches[0]?.id ?? null)
  }, [branchId, branches, selectedBranchId])

  const reportParams = useMemo(
    () => ({
      branch_id: branchId ?? undefined,
      from_date: dateRange.from ? format(dateRange.from, "yyyy-MM-dd") : undefined,
      to_date: dateRange.to ? format(dateRange.to, "yyyy-MM-dd") : undefined,
    }),
    [branchId, dateRange],
  )

  const reportQuery = useGetEmployeeRevenueReport(reportParams, { enabled: canViewRevenueReport })
  const detailQuery = useGetEmployeeRevenueDetail(selectedEmployee?.employee_id, reportParams, {
    enabled: canViewRevenueReport && !!selectedEmployee?.employee_id,
  })

  const sortedRows = useMemo(() => {
    const rows = [...(reportQuery.data ?? [])]

    rows.sort((left, right) => {
      const leftValue = getSortValue(left, sortKey)
      const rightValue = getSortValue(right, sortKey)

      if (typeof leftValue === "string" && typeof rightValue === "string") {
        const result = leftValue.localeCompare(rightValue, "vi")
        return sortDirection === "asc" ? result : -result
      }

      const result = Number(leftValue) - Number(rightValue)
      return sortDirection === "asc" ? result : -result
    })

    return rows
  }, [reportQuery.data, sortDirection, sortKey])

  const totalRows = sortedRows.length
  const totalRevenueValue = useMemo(
    () => sortedRows.reduce((sum, row) => sum + row.total_revenue, 0),
    [sortedRows],
  )
  const selectedBranchName = branches.find((branch) => branch.id === branchId)?.name ?? "Tất cả chi nhánh"
  const detailItems = detailQuery.data?.items ?? []

  const serviceDetailItems = useMemo(
    () => detailItems.filter((item) => item.role_text === "Phục vụ"),
    [detailItems],
  )
  const productDetailItems = useMemo(
    () => detailItems.filter((item) => item.role_text === "Bán hàng" && item.item_type_text === "Sản phẩm"),
    [detailItems],
  )
  const voucherDetailItems = useMemo(
    () => detailItems.filter((item) => item.role_text === "Bán hàng" && item.item_type_text === "Thẻ dịch vụ"),
    [detailItems],
  )
  const consultingDetailItems = useMemo(
    () => detailItems.filter((item) => item.role_text === "Tư vấn"),
    [detailItems],
  )
  const orderDetailItems = useMemo<RevenueOrderSummary[]>(() => {
    const orderMap = new Map<
      number,
      RevenueOrderSummary & {
        summarySet: Set<string>
      }
    >()

    for (const item of detailItems) {
      const current = orderMap.get(item.order_id) ?? {
        order_id: item.order_id,
        order_code: item.order_code,
        transaction_date: item.transaction_date,
        customer_name: item.customer_name || "Khách lẻ",
        branch_name: item.branch_name || "Chưa cập nhật",
        item_count: 0,
        qty_total: 0,
        revenue: 0,
        summaries: [],
        summarySet: new Set<string>(),
      }

      current.item_count += 1
      current.qty_total += item.qty
      current.revenue += item.revenue
      current.transaction_date = current.transaction_date || item.transaction_date
      current.customer_name = current.customer_name || item.customer_name || "Khách lẻ"
      current.branch_name = current.branch_name || item.branch_name || "Chưa cập nhật"

      const summaryLabel = item.role_text === "Tư vấn" ? "Tư vấn" : item.item_type_text
      if (summaryLabel) {
        current.summarySet.add(summaryLabel)
      }

      orderMap.set(item.order_id, current)
    }

    return Array.from(orderMap.values())
      .map(({ summarySet, ...order }) => ({
        ...order,
        summaries: Array.from(summarySet.values()),
      }))
      .sort((left, right) => {
        const leftTime = new Date(left.transaction_date).getTime()
        const rightTime = new Date(right.transaction_date).getTime()

        if (Number.isFinite(leftTime) && Number.isFinite(rightTime) && leftTime !== rightTime) {
          return rightTime - leftTime
        }

        return right.order_id - left.order_id
      })
  }, [detailItems])

  useEffect(() => {
    setSelectedEmployee(null)
  }, [branchId, dateRange.from, dateRange.to])

  useEffect(() => {
    setExpandedSections(DEFAULT_EXPANDED_SECTIONS)
  }, [selectedEmployee?.employee_id, branchId, dateRange.from?.getTime(), dateRange.to?.getTime()])

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDirection((current) => (current === "asc" ? "desc" : "asc"))
      return
    }

    setSortKey(key)
    setSortDirection(key === "employee_name" ? "asc" : "desc")
  }

  const handleExport = () => {
    const worksheetData = [
      [
        "Nhân viên",
        "Số lần phục vụ",
        "Doanh số dịch vụ",
        "Số sản phẩm đã bán",
        "Doanh số sản phẩm",
        "Tổng số thẻ đã bán",
        "Doanh số bán thẻ",
        "Số lần tư vấn",
        "Doanh số tư vấn",
        "Tổng doanh số",
      ],
      ...sortedRows.map((row) => [
        row.employee_name,
        row.service_count,
        formatCurrencyVND(row.service_revenue),
        row.product_count,
        formatCurrencyVND(row.product_revenue),
        row.voucher_count,
        formatCurrencyVND(row.voucher_revenue),
        row.consulting_count,
        formatCurrencyVND(row.consulting_revenue),
        formatCurrencyVND(row.total_revenue),
      ]),
    ]

    const worksheet = XLSX.utils.aoa_to_sheet(worksheetData)
    worksheet["!cols"] = [
      { wch: 26 },
      { wch: 14 },
      { wch: 18 },
      { wch: 16 },
      { wch: 18 },
      { wch: 16 },
      { wch: 18 },
      { wch: 14 },
      { wch: 18 },
      { wch: 18 },
    ]

    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, "Bao cao doanh thu")

    const filename = [
      "bao-cao-doanh-thu",
      dateRange.from ? format(dateRange.from, "dd-MM-yyyy") : "tu-ngay",
      dateRange.to ? format(dateRange.to, "dd-MM-yyyy") : "den-ngay",
    ].join("_")

    XLSX.writeFile(workbook, `${filename}.xlsx`)
  }

  const handleReset = () => {
    setBranchId(selectedBranchId ?? branches[0]?.id ?? null)
    setDateRange(DEFAULT_DATE_RANGE())
    setSortKey("employee_name")
    setSortDirection("asc")
  }

  if (!canViewRevenueReport) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
        Bạn không có quyền xem báo cáo doanh thu nhân viên.
      </div>
    )
  }

  return (
    <div className="space-y-1 bg-slate-50 px-2.5 py-1.5 md:px-3 md:py-2">
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50/80 px-3 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cyan-600 text-white">
              <BarChart3 className="h-4 w-4" />
            </div>
            <h1 className="text-base font-semibold text-slate-900">Doanh thu nhân viên</h1>
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-2">
            <div className="flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5">
              <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Chi nhánh</span>
              <Select
                value={branchId ? String(branchId) : ""}
                onValueChange={(value) => setBranchId(value ? Number(value) : null)}
              >
                <SelectTrigger className="h-7 w-[128px] border-0 bg-transparent px-0 text-[13px] shadow-none focus:ring-0 focus:ring-offset-0">
                  <SelectValue placeholder="Chọn chi nhánh" />
                </SelectTrigger>
                <SelectContent>
                  {branches.map((branch) => (
                    <SelectItem key={branch.id} value={String(branch.id)}>
                      {branch.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <DateRangePicker
              value={dateRange}
              onChange={(next) =>
                setDateRange({
                  from: next?.from ?? dateRange.from,
                  to: next?.to ?? next?.from ?? dateRange.to,
                })
              }
              className="!flex"
              buttonClassName="h-8 min-h-8 rounded-lg border-slate-200 px-2.5 text-[13px] font-normal shadow-none hover:bg-slate-50"
            />

            <div className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-600">
              <span className="font-semibold uppercase tracking-wide text-slate-500">Nhân viên</span>
              <span className="font-semibold text-slate-900">{totalRows.toLocaleString("vi-VN")}</span>
            </div>
            <div className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-600">
              <span className="font-semibold uppercase tracking-wide text-slate-500">Tổng</span>
              <span className="font-semibold text-slate-900">{formatCurrencyVND(totalRevenueValue)}</span>
            </div>
            {reportQuery.isFetching && !reportQuery.isLoading ? (
              <div className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 text-xs text-amber-700">
                <Loader2 className="h-4 w-4 animate-spin" />
                Đang cập nhật
              </div>
            ) : null}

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
              disabled={sortedRows.length === 0}
              className="h-8 bg-cyan-600 px-3 text-xs text-white hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <FileSpreadsheet className="mr-1.5 h-4 w-4" />
              Xuất Excel
            </Button>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-1 border-b border-slate-200 bg-slate-50/70 px-3 py-1.5 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900">Bảng số liệu chi tiết</h2>
          </div>
          <div className="text-xs text-slate-500">
            Hiển thị {totalRows.toLocaleString("vi-VN")} nhân viên
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-[1360px] w-full border-separate border-spacing-0">
            <thead>
              <tr>
                <SortHeader
                  label="Nhân viên"
                  sortKey="employee_name"
                  activeKey={sortKey}
                  direction={sortDirection}
                  onSort={handleSort}
                  align="left"
                />
                <SortHeader
                  label="Số lần phục vụ"
                  sortKey="service_count"
                  activeKey={sortKey}
                  direction={sortDirection}
                  onSort={handleSort}
                />
                <SortHeader
                  label="Doanh số dịch vụ"
                  sortKey="service_revenue"
                  activeKey={sortKey}
                  direction={sortDirection}
                  onSort={handleSort}
                />
                <SortHeader
                  label="Số sản phẩm đã bán"
                  sortKey="product_count"
                  activeKey={sortKey}
                  direction={sortDirection}
                  onSort={handleSort}
                />
                <SortHeader
                  label="Doanh số sản phẩm"
                  sortKey="product_revenue"
                  activeKey={sortKey}
                  direction={sortDirection}
                  onSort={handleSort}
                />
                <SortHeader
                  label="Tổng số thẻ đã bán"
                  sortKey="voucher_count"
                  activeKey={sortKey}
                  direction={sortDirection}
                  onSort={handleSort}
                />
                <SortHeader
                  label="Doanh số bán thẻ"
                  sortKey="voucher_revenue"
                  activeKey={sortKey}
                  direction={sortDirection}
                  onSort={handleSort}
                />
                <SortHeader
                  label="Số lần tư vấn"
                  sortKey="consulting_count"
                  activeKey={sortKey}
                  direction={sortDirection}
                  onSort={handleSort}
                />
                <SortHeader
                  label="Doanh số tư vấn"
                  sortKey="consulting_revenue"
                  activeKey={sortKey}
                  direction={sortDirection}
                  onSort={handleSort}
                />
                <SortHeader
                  label="Tổng doanh số"
                  sortKey="total_revenue"
                  activeKey={sortKey}
                  direction={sortDirection}
                  onSort={handleSort}
                />
              </tr>
            </thead>
            <tbody>
              {reportQuery.isLoading ? (
                <tr>
                  <td colSpan={10} className="px-4 py-14">
                    <div className="flex flex-col items-center justify-center gap-3 text-center">
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-sky-50 text-sky-600">
                        <Loader2 className="h-5 w-5 animate-spin" />
                      </div>
                      <div className="text-sm font-medium text-slate-700">Đang tải dữ liệu doanh thu...</div>
                    </div>
                  </td>
                </tr>
              ) : reportQuery.isError ? (
                <tr>
                  <td colSpan={10} className="px-4 py-14">
                    <div className="flex flex-col items-center justify-center gap-3 text-center">
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-600">
                        <TriangleAlert className="h-5 w-5" />
                      </div>
                      <div className="text-sm font-medium text-slate-700">Không tải được báo cáo doanh thu.</div>
                      <p className="max-w-md text-xs text-slate-500">
                        Kiểm tra lại quyền truy cập hoặc bộ lọc hiện tại rồi thử tải lại.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : sortedRows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-14">
                    <div className="flex flex-col items-center justify-center gap-3 text-center">
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                        <BarChart3 className="h-5 w-5" />
                      </div>
                      <div className="text-sm font-medium text-slate-700">Chưa có dữ liệu trong khoảng đã chọn.</div>
                      <p className="max-w-md text-xs text-slate-500">
                        Thử đổi khoảng ngày hoặc chi nhánh để xem doanh thu đã phát sinh.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                sortedRows.map((row, index) => (
                  <tr
                    key={row.employee_id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedEmployee(row)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault()
                        setSelectedEmployee(row)
                      }
                    }}
                    className={`${index % 2 === 0 ? "bg-white" : "bg-slate-50/40"} cursor-pointer transition-colors hover:bg-sky-50/50`}
                  >
                    <td className={`${BODY_CELL_CLASS} min-w-[196px] whitespace-nowrap text-left text-[14px] font-semibold text-slate-800`}>
                      {row.employee_name}
                    </td>
                    <td className={`${BODY_CELL_CLASS} whitespace-nowrap text-right`}>{formatCount(row.service_count)}</td>
                    <td className={`${BODY_CELL_CLASS} whitespace-nowrap text-right font-medium text-emerald-700`}>
                      {formatCurrencyVND(row.service_revenue)}
                    </td>
                    <td className={`${BODY_CELL_CLASS} whitespace-nowrap text-right`}>{formatCount(row.product_count)}</td>
                    <td className={`${BODY_CELL_CLASS} whitespace-nowrap text-right font-medium text-emerald-700`}>
                      {formatCurrencyVND(row.product_revenue)}
                    </td>
                    <td className={`${BODY_CELL_CLASS} whitespace-nowrap text-right`}>{formatCount(row.voucher_count)}</td>
                    <td className={`${BODY_CELL_CLASS} whitespace-nowrap text-right font-medium text-emerald-700`}>
                      {formatCurrencyVND(row.voucher_revenue)}
                    </td>
                    <td className={`${BODY_CELL_CLASS} whitespace-nowrap text-right`}>{formatCount(row.consulting_count)}</td>
                    <td className={`${BODY_CELL_CLASS} whitespace-nowrap text-right font-medium text-emerald-700`}>
                      {formatCurrencyVND(row.consulting_revenue)}
                    </td>
                    <td className={`${BODY_CELL_CLASS} whitespace-nowrap text-right font-semibold text-slate-900`}>
                      {formatCurrencyVND(row.total_revenue)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-slate-100 px-3.5 py-2 text-[13px] text-slate-500">
          Hiển thị toàn bộ {totalRows.toLocaleString("vi-VN")} nhân viên trong kỳ đã chọn.
        </div>
      </div>

      <Sheet open={Boolean(selectedEmployee)} onOpenChange={(open) => !open && setSelectedEmployee(null)}>
        <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-[580px]">
          <SheetHeader className="border-b border-slate-200 bg-slate-50 px-5 py-4 text-left">
            <div className="pr-8">
              <SheetTitle className="text-base text-slate-900">
                {detailQuery.data?.employee_name || selectedEmployee?.employee_name || "Chi tiết doanh thu"}
              </SheetTitle>
              <div className="mt-1 text-xs text-slate-500">
                {selectedBranchName} • {dateRange.from ? format(dateRange.from, "dd/MM/yyyy") : "—"} - {dateRange.to ? format(dateRange.to, "dd/MM/yyyy") : "—"}
              </div>
            </div>

            <div className="mt-3 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs text-emerald-700">
              Tổng doanh thu: {formatCurrencyVND(detailQuery.data?.total_revenue ?? selectedEmployee?.total_revenue ?? 0)}
            </div>
          </SheetHeader>

          <div className="space-y-3 overflow-y-auto bg-slate-50 p-4">
            {detailQuery.isLoading ? (
              <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-sky-50 text-sky-600">
                  <Loader2 className="h-5 w-5 animate-spin" />
                </div>
                <div className="text-sm font-medium text-slate-700">Đang tải chi tiết doanh thu...</div>
              </div>
            ) : detailQuery.isError ? (
              <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-6 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-600">
                  <TriangleAlert className="h-5 w-5" />
                </div>
                <div className="text-sm font-medium text-slate-700">Không tải được chi tiết doanh thu.</div>
                <div className="text-xs text-slate-500">Thử đóng panel và mở lại dòng nhân viên.</div>
              </div>
            ) : (
              <>
                <div className="grid gap-2 md:grid-cols-2">
                  <RevenueMetricCard
                    label="Dịch vụ"
                    count={detailQuery.data?.service_count ?? selectedEmployee?.service_count ?? 0}
                    revenue={detailQuery.data?.service_revenue ?? selectedEmployee?.service_revenue ?? 0}
                  />
                  <RevenueMetricCard
                    label="Sản phẩm"
                    count={detailQuery.data?.product_count ?? selectedEmployee?.product_count ?? 0}
                    revenue={detailQuery.data?.product_revenue ?? selectedEmployee?.product_revenue ?? 0}
                  />
                  <RevenueMetricCard
                    label="Thẻ dịch vụ"
                    count={detailQuery.data?.voucher_count ?? selectedEmployee?.voucher_count ?? 0}
                    revenue={detailQuery.data?.voucher_revenue ?? selectedEmployee?.voucher_revenue ?? 0}
                  />
                  <RevenueMetricCard
                    label="Tư vấn"
                    count={detailQuery.data?.consulting_count ?? selectedEmployee?.consulting_count ?? 0}
                    revenue={detailQuery.data?.consulting_revenue ?? selectedEmployee?.consulting_revenue ?? 0}
                  />
                </div>

                <RevenueSectionCard
                  icon={<ClipboardList className="h-4 w-4" />}
                  title="Đơn hàng tham gia"
                  summary={`${formatCount(orderDetailItems.length)} đơn • ${formatCurrencyVND(orderDetailItems.reduce((sum, order) => sum + order.revenue, 0))}`}
                  open={expandedSections.orders}
                  onOpenChange={(open) => setExpandedSections((current) => ({ ...current, orders: open }))}
                >
                  <RevenueOrderList
                    orders={orderDetailItems}
                    emptyText="Chưa có đơn hàng nào trong kỳ này."
                  />
                </RevenueSectionCard>

                <RevenueSectionCard
                  icon={<ShoppingBag className="h-4 w-4" />}
                  title="Dịch vụ"
                  summary={`${formatCount(detailQuery.data?.service_count ?? selectedEmployee?.service_count ?? 0)} lượt • ${formatCurrencyVND(detailQuery.data?.service_revenue ?? selectedEmployee?.service_revenue ?? 0)}`}
                  open={expandedSections.services}
                  onOpenChange={(open) => setExpandedSections((current) => ({ ...current, services: open }))}
                >
                  <RevenueDetailList
                    items={serviceDetailItems}
                    emptyText="Chưa có doanh thu dịch vụ trong kỳ này."
                  />
                </RevenueSectionCard>

                <RevenueSectionCard
                  icon={<Package className="h-4 w-4" />}
                  title="Sản phẩm"
                  summary={`${formatCount(detailQuery.data?.product_count ?? selectedEmployee?.product_count ?? 0)} lượt • ${formatCurrencyVND(detailQuery.data?.product_revenue ?? selectedEmployee?.product_revenue ?? 0)}`}
                  open={expandedSections.products}
                  onOpenChange={(open) => setExpandedSections((current) => ({ ...current, products: open }))}
                >
                  <RevenueDetailList
                    items={productDetailItems}
                    emptyText="Chưa có doanh thu sản phẩm trong kỳ này."
                  />
                </RevenueSectionCard>

                <RevenueSectionCard
                  icon={<Ticket className="h-4 w-4" />}
                  title="Thẻ dịch vụ"
                  summary={`${formatCount(detailQuery.data?.voucher_count ?? selectedEmployee?.voucher_count ?? 0)} lượt • ${formatCurrencyVND(detailQuery.data?.voucher_revenue ?? selectedEmployee?.voucher_revenue ?? 0)}`}
                  open={expandedSections.vouchers}
                  onOpenChange={(open) => setExpandedSections((current) => ({ ...current, vouchers: open }))}
                >
                  <RevenueDetailList
                    items={voucherDetailItems}
                    emptyText="Chưa có doanh thu thẻ dịch vụ trong kỳ này."
                  />
                </RevenueSectionCard>

                <RevenueSectionCard
                  icon={<MessageSquare className="h-4 w-4" />}
                  title="Tư vấn"
                  summary={`${formatCount(detailQuery.data?.consulting_count ?? selectedEmployee?.consulting_count ?? 0)} lượt • ${formatCurrencyVND(detailQuery.data?.consulting_revenue ?? selectedEmployee?.consulting_revenue ?? 0)}`}
                  open={expandedSections.consulting}
                  onOpenChange={(open) => setExpandedSections((current) => ({ ...current, consulting: open }))}
                >
                  <RevenueDetailList
                    items={consultingDetailItems}
                    emptyText="Chưa có doanh thu tư vấn trong kỳ này."
                    showItemType
                  />
                </RevenueSectionCard>
              </>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
