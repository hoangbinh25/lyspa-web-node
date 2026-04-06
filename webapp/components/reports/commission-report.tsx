"use client"

import { useEffect, useMemo, useState, type ReactNode } from "react"
import { useQueries } from "@tanstack/react-query"
import {
  Briefcase,
  Building2,
  ChevronDown,
  CreditCard,
  Package,
  RefreshCcw,
  Search,
  ShoppingCart,
  TrendingUp,
  Users,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import OrderDetailPanel from "@/components/orders/order-detail-panel"
import { useGetEmployeeParticipationDetail, useGetListEmployee } from "@/queries/employee"
import { useGetBranchList } from "@/queries/branches"
import {
  getDetail,
  type IEmployeeParticipationOrder,
  type IEmployeeListItem,
  type IGetEmployeeDetailResponse,
  type IEmployeeParticipationDetailResponse,
} from "@/lib/api/employee"
import { EmployeeStatus, getEmployeeStatusLabel } from "@/lib/types/enum"
import type { IOrderListItem } from "@/lib/api/order"
import { formatCurrencyVND } from "@/lib/utils/currency"

type EmployeeReportRow = IEmployeeListItem & {
  total_revenue: number
  total_orders: number
  customer_count: number
  customer_order_count: number
  total_service_qty: number
  total_product_qty: number
  total_voucher_qty: number
  avg_revenue_per_order: number
  stats_loaded: boolean
}

type ExpandableListKey = "orders" | "services" | "products" | "vouchers"

const EMPTY_STATS = {
  total_revenue: 0,
  total_orders: 0,
  customer_count: 0,
  customer_order_count: 0,
  total_service_qty: 0,
  total_product_qty: 0,
  total_voucher_qty: 0,
}

const DETAIL_LIST_PAGE_SIZE = 12

const DEFAULT_VISIBLE_COUNTS: Record<ExpandableListKey, number> = {
  orders: DETAIL_LIST_PAGE_SIZE,
  services: DETAIL_LIST_PAGE_SIZE,
  products: DETAIL_LIST_PAGE_SIZE,
  vouchers: DETAIL_LIST_PAGE_SIZE,
}

const getStatusBadgeClass = (status: number) => {
  switch (status) {
    case EmployeeStatus.Working:
      return "border-emerald-200 bg-emerald-50 text-emerald-700"
    case EmployeeStatus.Resigned:
      return "border-rose-200 bg-rose-50 text-rose-700"
    default:
      return "border-amber-200 bg-amber-50 text-amber-700"
  }
}

const formatCount = (value: number) => value.toLocaleString("vi-VN")
const formatPercent = (value: number) => `${value.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%`
const formatDateLabel = (value?: string | null) => (value ? new Date(value).toLocaleDateString("vi-VN") : "Chưa cập nhật")
const toOrderListItem = (order: IEmployeeParticipationOrder): IOrderListItem => ({
  order_id: order.order_id ?? order.order_detail_id,
  id: order.order_id ?? order.order_detail_id,
  full_name: order.customer_name || "Khách lẻ",
  phone_number: order.customer_phone ?? "",
  code: order.order_code,
  branch_id: order.branch_id,
  customer_id: order.customer_id ?? 0,
  status: order.status,
  subtotal: order.order_total,
  line_discount_total: 0,
  order_discount_total: 0,
  tax_total: 0,
  fee_total: 0,
  grand_total: order.order_total,
  paid_total: order.paid_total,
  note: null,
  client_request_id: null,
  created_by: "",
  created_date: order.transaction_date,
  updated_date: order.transaction_date,
})

function DetailMetricRow({
  icon,
  label,
  value,
  hint,
}: {
  icon: ReactNode
  label: string
  value: string
  hint?: string
}) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <div className="rounded-lg bg-slate-100 p-2 text-slate-600">{icon}</div>
        <div className="min-w-0">
          <div className="truncate text-sm font-medium text-slate-700">{label}</div>
          {hint ? <div className="text-xs text-slate-500">{hint}</div> : null}
        </div>
      </div>
      <div className="shrink-0 text-right text-sm font-semibold text-slate-900">{value}</div>
    </div>
  )
}

function ExpandableDetailRow({
  icon,
  label,
  value,
  hint,
  open,
  onOpenChange,
  children,
  disabled,
}: {
  icon: ReactNode
  label: string
  value: string
  hint?: string
  open: boolean
  onOpenChange: (open: boolean) => void
  children: ReactNode
  disabled?: boolean
}) {
  return (
    <Collapsible open={disabled ? false : open} onOpenChange={onOpenChange}>
      <CollapsibleTrigger asChild disabled={disabled}>
        <button
          type="button"
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50 disabled:cursor-default disabled:hover:bg-transparent"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="rounded-lg bg-slate-100 p-2 text-slate-600">{icon}</div>
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-slate-700">{label}</div>
              {hint ? <div className="text-xs text-slate-500">{hint}</div> : null}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <div className="text-right text-sm font-semibold text-slate-900">{value}</div>
            {!disabled ? (
              <ChevronDown
                className={`h-4 w-4 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`}
              />
            ) : null}
          </div>
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent className="border-t border-slate-100 bg-slate-50">
        <div>{children}</div>
      </CollapsibleContent>
    </Collapsible>
  )
}

function DetailSection({
  title,
  children,
  contentClassName,
}: {
  title: string
  children: ReactNode
  contentClassName?: string
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="border-b border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
        {title}
      </div>
      <div className={`divide-y divide-slate-100 ${contentClassName ?? ""}`}>{children}</div>
    </div>
  )
}

function DetailSectionState({ children }: { children: ReactNode }) {
  return <div className="px-4 py-5 text-sm text-slate-500">{children}</div>
}

function LoadMoreListFooter({
  remaining,
  onClick,
}: {
  remaining: number
  onClick: () => void
}) {
  return (
    <div className="border-t border-slate-200 px-4 py-2.5">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onClick}
        className="h-8 w-full border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
      >
        Tải thêm {Math.min(remaining, DETAIL_LIST_PAGE_SIZE)} mục
      </Button>
    </div>
  )
}

function EmployeeReportDetailSheet({
  row,
  rank,
  totalRevenueAllEmployees,
  participationDetail,
  isParticipationLoading,
  open,
  onOpenChange,
}: {
  row: EmployeeReportRow | null
  rank: number
  totalRevenueAllEmployees: number
  participationDetail: IEmployeeParticipationDetailResponse | null | undefined
  isParticipationLoading: boolean
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const orders = participationDetail?.orders ?? []
  const items = participationDetail?.items ?? []
  const serviceItems = items.filter((item) => item.type_text === "Dịch vụ")
  const productItems = items.filter((item) => item.type_text === "Sản phẩm")
  const voucherItems = items.filter((item) => item.type_text === "Thẻ dịch vụ")
  const [expandedKey, setExpandedKey] = useState<string | null>(null)
  const [selectedOrder, setSelectedOrder] = useState<IOrderListItem | null>(null)
  const [visibleCounts, setVisibleCounts] = useState<Record<ExpandableListKey, number>>(DEFAULT_VISIBLE_COUNTS)

  useEffect(() => {
    setExpandedKey(null)
    setSelectedOrder(null)
    setVisibleCounts(DEFAULT_VISIBLE_COUNTS)
  }, [row?.id])

  useEffect(() => {
    if (!open) {
      setSelectedOrder(null)
    }
  }, [open])

  if (!row) return null

  const totalItems = row.total_service_qty + row.total_product_qty + row.total_voucher_qty
  const customerOrderRate = row.total_orders > 0 ? (row.customer_order_count / row.total_orders) * 100 : 0
  const revenueShare = totalRevenueAllEmployees > 0 ? (row.total_revenue / totalRevenueAllEmployees) * 100 : 0
  const startedDateLabel = formatDateLabel(row.started_date)
  const showMoreItems = (key: ExpandableListKey, totalCount: number) => {
    setVisibleCounts((previous) => ({
      ...previous,
      [key]: Math.min(previous[key] + DETAIL_LIST_PAGE_SIZE, totalCount),
    }))
  }

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-xl">
        <SheetHeader className="border-b border-slate-200 bg-slate-50 px-5 py-4 text-left">
          <div className="pr-8">
            <div className="flex flex-wrap items-center gap-2">
              <SheetTitle className="text-base text-slate-900">{row.full_name}</SheetTitle>
              <Badge variant="outline" className={`text-xs ${getStatusBadgeClass(row.employee_status)}`}>
                {getEmployeeStatusLabel(row.employee_status)}
              </Badge>
            </div>
            <SheetDescription className="mt-1 text-xs">
              {row.code || "—"} • {row.position_name || "Chưa cập nhật"} • {row.branch_name || row.branches?.[0]?.branch_name || "Chưa cập nhật"}
            </SheetDescription>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <div className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs text-emerald-700">
              Top doanh thu #{rank}
            </div>
            <div className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-600">
              Bắt đầu: {startedDateLabel}
            </div>
          </div>
        </SheetHeader>

        <div className="space-y-3 overflow-y-auto bg-slate-50 p-4">
          <DetailSection title="Doanh thu">
            <DetailMetricRow
              icon={<TrendingUp className="h-4 w-4" />}
              label="Tổng doanh thu"
              value={row.stats_loaded ? formatCurrencyVND(row.total_revenue) : "..."}
              hint="Tổng từ các item nhân viên tham gia"
            />
            <DetailMetricRow
              icon={<ShoppingCart className="h-4 w-4" />}
              label="Doanh thu TB / đơn"
              value={row.stats_loaded ? formatCurrencyVND(row.avg_revenue_per_order) : "..."}
            />
            <DetailMetricRow
              icon={<Users className="h-4 w-4" />}
              label="Tỷ trọng doanh thu"
              value={row.stats_loaded ? formatPercent(revenueShare) : "..."}
              hint="So với toàn bộ nhân viên đang hiển thị"
            />
          </DetailSection>

          <DetailSection title="Đơn Hàng Và Khách">
            <ExpandableDetailRow
              icon={<ShoppingCart className="h-4 w-4" />}
              label="Số đơn tham gia"
              value={row.stats_loaded ? formatCount(row.total_orders) : "..."}
              open={expandedKey === "orders"}
              onOpenChange={(nextOpen) => setExpandedKey(nextOpen ? "orders" : null)}
              disabled={!isParticipationLoading && orders.length === 0}
            >
              {isParticipationLoading ? (
                <DetailSectionState>Đang tải danh sách đơn hàng...</DetailSectionState>
              ) : orders.length === 0 ? (
                <DetailSectionState>Chưa có đơn hàng tham gia.</DetailSectionState>
              ) : (
                <>
                  {orders.slice(0, visibleCounts.orders).map((order) => (
                    <button
                      key={`${order.order_detail_id}-${order.order_id ?? 0}`}
                      type="button"
                      onClick={() => setSelectedOrder(toOrderListItem(order))}
                      className="flex w-full items-start justify-between gap-3 px-4 py-2.5 text-left transition-colors hover:bg-white"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <div className="text-sm font-semibold text-sky-700">{order.order_code}</div>
                          <Badge variant="outline" className="text-[11px] text-slate-600">
                            {formatCount(order.participated_item_count)} mục
                          </Badge>
                          <span className="text-[11px] text-slate-400">Nhấn để xem chi tiết</span>
                        </div>
                        <div className="mt-1 text-xs text-slate-500">
                          {(order.customer_name || "Khách lẻ") + " • " + (order.branch_name || "Chưa cập nhật")}
                        </div>
                        <div className="mt-1 text-xs text-slate-400">{formatDateLabel(order.transaction_date)}</div>
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="text-sm font-semibold text-slate-900">{formatCurrencyVND(order.employee_revenue)}</div>
                        <div className="text-xs text-slate-500">Doanh thu tham gia</div>
                        <div className="text-xs text-slate-400">Tổng đơn: {formatCurrencyVND(order.order_total)}</div>
                      </div>
                    </button>
                  ))}
                  {visibleCounts.orders < orders.length ? (
                    <LoadMoreListFooter
                      remaining={orders.length - visibleCounts.orders}
                      onClick={() => showMoreItems("orders", orders.length)}
                    />
                  ) : null}
                </>
              )}
            </ExpandableDetailRow>
            <DetailMetricRow
              icon={<Users className="h-4 w-4" />}
              label="Khách hàng"
              value={row.stats_loaded ? formatCount(row.customer_count) : "..."}
              hint="Số khách unique"
            />
            <DetailMetricRow
              icon={<Users className="h-4 w-4" />}
              label="Đơn có khách"
              value={row.stats_loaded ? formatCount(row.customer_order_count) : "..."}
            />
            <DetailMetricRow
              icon={<Users className="h-4 w-4" />}
              label="Tỷ lệ đơn có khách"
              value={row.stats_loaded ? formatPercent(customerOrderRate) : "..."}
            />
          </DetailSection>

          <DetailSection title="Cơ Cấu Lượt">
            <ExpandableDetailRow
              icon={<Briefcase className="h-4 w-4" />}
              label="Dịch vụ"
              value={row.stats_loaded ? formatCount(row.total_service_qty) : "..."}
              open={expandedKey === "services"}
              onOpenChange={(nextOpen) => setExpandedKey(nextOpen ? "services" : null)}
              disabled={!isParticipationLoading && serviceItems.length === 0}
            >
              {isParticipationLoading ? (
                <DetailSectionState>Đang tải danh sách dịch vụ...</DetailSectionState>
              ) : serviceItems.length === 0 ? (
                <DetailSectionState>Chưa có dịch vụ được gán.</DetailSectionState>
              ) : (
                <>
                  {serviceItems.slice(0, visibleCounts.services).map((item) => (
                    <div key={item.order_item_id} className="flex items-start justify-between gap-3 px-4 py-2.5">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <div className="text-sm font-semibold text-slate-900">{item.item_name}</div>
                          {item.participation_roles.map((role) => (
                            <Badge key={`${item.order_item_id}-${role}`} className="bg-blue-50 text-[11px] text-blue-700 hover:bg-blue-50">
                              {role}
                            </Badge>
                          ))}
                        </div>
                        <div className="mt-1 text-xs text-slate-500">
                          {item.order_code} • {(item.customer_name || "Khách lẻ") + " • " + (item.branch_name || "Chưa cập nhật")}
                        </div>
                        <div className="mt-1 text-xs text-slate-400">
                          SL {formatCount(item.qty)} • Đơn giá {formatCurrencyVND(item.unit_price)} • {formatDateLabel(item.transaction_date)}
                        </div>
                      </div>
                      <div className="shrink-0 text-right text-sm font-semibold text-slate-900">
                        {formatCurrencyVND(item.line_total)}
                      </div>
                    </div>
                  ))}
                  {visibleCounts.services < serviceItems.length ? (
                    <LoadMoreListFooter
                      remaining={serviceItems.length - visibleCounts.services}
                      onClick={() => showMoreItems("services", serviceItems.length)}
                    />
                  ) : null}
                </>
              )}
            </ExpandableDetailRow>
            <ExpandableDetailRow
              icon={<Package className="h-4 w-4" />}
              label="Sản phẩm"
              value={row.stats_loaded ? formatCount(row.total_product_qty) : "..."}
              open={expandedKey === "products"}
              onOpenChange={(nextOpen) => setExpandedKey(nextOpen ? "products" : null)}
              disabled={!isParticipationLoading && productItems.length === 0}
            >
              {isParticipationLoading ? (
                <DetailSectionState>Đang tải danh sách sản phẩm...</DetailSectionState>
              ) : productItems.length === 0 ? (
                <DetailSectionState>Chưa có sản phẩm được bán.</DetailSectionState>
              ) : (
                <>
                  {productItems.slice(0, visibleCounts.products).map((item) => (
                    <div key={item.order_item_id} className="flex items-start justify-between gap-3 px-4 py-2.5">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <div className="text-sm font-semibold text-slate-900">{item.item_name}</div>
                          {item.participation_roles.map((role) => (
                            <Badge key={`${item.order_item_id}-${role}`} className="bg-blue-50 text-[11px] text-blue-700 hover:bg-blue-50">
                              {role}
                            </Badge>
                          ))}
                        </div>
                        <div className="mt-1 text-xs text-slate-500">
                          {item.order_code} • {(item.customer_name || "Khách lẻ") + " • " + (item.branch_name || "Chưa cập nhật")}
                        </div>
                        <div className="mt-1 text-xs text-slate-400">
                          SL {formatCount(item.qty)} • Đơn giá {formatCurrencyVND(item.unit_price)} • {formatDateLabel(item.transaction_date)}
                        </div>
                      </div>
                      <div className="shrink-0 text-right text-sm font-semibold text-slate-900">
                        {formatCurrencyVND(item.line_total)}
                      </div>
                    </div>
                  ))}
                  {visibleCounts.products < productItems.length ? (
                    <LoadMoreListFooter
                      remaining={productItems.length - visibleCounts.products}
                      onClick={() => showMoreItems("products", productItems.length)}
                    />
                  ) : null}
                </>
              )}
            </ExpandableDetailRow>
            <ExpandableDetailRow
              icon={<CreditCard className="h-4 w-4" />}
              label="Thẻ dịch vụ"
              value={row.stats_loaded ? formatCount(row.total_voucher_qty) : "..."}
              open={expandedKey === "vouchers"}
              onOpenChange={(nextOpen) => setExpandedKey(nextOpen ? "vouchers" : null)}
              disabled={!isParticipationLoading && voucherItems.length === 0}
            >
              {isParticipationLoading ? (
                <DetailSectionState>Đang tải danh sách thẻ dịch vụ...</DetailSectionState>
              ) : voucherItems.length === 0 ? (
                <DetailSectionState>Chưa có thẻ dịch vụ được bán.</DetailSectionState>
              ) : (
                <>
                  {voucherItems.slice(0, visibleCounts.vouchers).map((item) => (
                    <div key={item.order_item_id} className="flex items-start justify-between gap-3 px-4 py-2.5">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <div className="text-sm font-semibold text-slate-900">{item.item_name}</div>
                          {item.participation_roles.map((role) => (
                            <Badge key={`${item.order_item_id}-${role}`} className="bg-blue-50 text-[11px] text-blue-700 hover:bg-blue-50">
                              {role}
                            </Badge>
                          ))}
                        </div>
                        <div className="mt-1 text-xs text-slate-500">
                          {item.order_code} • {(item.customer_name || "Khách lẻ") + " • " + (item.branch_name || "Chưa cập nhật")}
                        </div>
                        <div className="mt-1 text-xs text-slate-400">
                          SL {formatCount(item.qty)} • Đơn giá {formatCurrencyVND(item.unit_price)} • {formatDateLabel(item.transaction_date)}
                        </div>
                      </div>
                      <div className="shrink-0 text-right text-sm font-semibold text-slate-900">
                        {formatCurrencyVND(item.line_total)}
                      </div>
                    </div>
                  ))}
                  {visibleCounts.vouchers < voucherItems.length ? (
                    <LoadMoreListFooter
                      remaining={voucherItems.length - visibleCounts.vouchers}
                      onClick={() => showMoreItems("vouchers", voucherItems.length)}
                    />
                  ) : null}
                </>
              )}
            </ExpandableDetailRow>
            <DetailMetricRow
              icon={<Briefcase className="h-4 w-4" />}
              label="Tổng lượt"
              value={row.stats_loaded ? formatCount(totalItems) : "..."}
            />
          </DetailSection>
        </div>
        </SheetContent>
      </Sheet>

      {selectedOrder ? <OrderDetailPanel order={selectedOrder} onClose={() => setSelectedOrder(null)} /> : null}
    </>
  )
}

export function CommissionReport() {
  const [searchQuery, setSearchQuery] = useState("")
  const [branchFilter, setBranchFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<number | null>(null)

  const baseEmployeeParams = useMemo(
    () => ({
      page_size: 50,
      text_search: searchQuery.trim() || undefined,
      branch_ids: branchFilter === "all" ? undefined : [Number(branchFilter)],
    }),
    [branchFilter, searchQuery],
  )

  const shouldShowWorking = statusFilter === "all" || statusFilter === String(EmployeeStatus.Working)
  const shouldShowResigned = statusFilter === "all" || statusFilter === String(EmployeeStatus.Resigned)
  const shouldShowAbsence = statusFilter === "all" || statusFilter === String(EmployeeStatus.Absence)

  const workingEmployeesQuery = useGetListEmployee(
    { ...baseEmployeeParams, employee_status: EmployeeStatus.Working },
    { enabled: shouldShowWorking },
  )

  const resignedEmployeesQuery = useGetListEmployee(
    { ...baseEmployeeParams, employee_status: EmployeeStatus.Resigned },
    { enabled: shouldShowResigned },
  )

  const absenceEmployeesQuery = useGetListEmployee(
    { ...baseEmployeeParams, employee_status: EmployeeStatus.Absence },
    { enabled: shouldShowAbsence },
  )

  const {
    data: branchesData,
    hasNextPage: hasNextBranchPage,
    fetchNextPage: fetchNextBranchPage,
    isFetchingNextPage: isFetchingNextBranchPage,
  } = useGetBranchList({ page_size: 50 })

  useEffect(() => {
    if (shouldShowWorking && workingEmployeesQuery.hasNextPage && !workingEmployeesQuery.isFetchingNextPage) {
      workingEmployeesQuery.fetchNextPage()
    }
  }, [
    shouldShowWorking,
    workingEmployeesQuery.fetchNextPage,
    workingEmployeesQuery.hasNextPage,
    workingEmployeesQuery.isFetchingNextPage,
  ])

  useEffect(() => {
    if (shouldShowResigned && resignedEmployeesQuery.hasNextPage && !resignedEmployeesQuery.isFetchingNextPage) {
      resignedEmployeesQuery.fetchNextPage()
    }
  }, [
    resignedEmployeesQuery.fetchNextPage,
    resignedEmployeesQuery.hasNextPage,
    resignedEmployeesQuery.isFetchingNextPage,
    shouldShowResigned,
  ])

  useEffect(() => {
    if (shouldShowAbsence && absenceEmployeesQuery.hasNextPage && !absenceEmployeesQuery.isFetchingNextPage) {
      absenceEmployeesQuery.fetchNextPage()
    }
  }, [
    absenceEmployeesQuery.fetchNextPage,
    absenceEmployeesQuery.hasNextPage,
    absenceEmployeesQuery.isFetchingNextPage,
    shouldShowAbsence,
  ])

  useEffect(() => {
    if (hasNextBranchPage && !isFetchingNextBranchPage) {
      fetchNextBranchPage()
    }
  }, [fetchNextBranchPage, hasNextBranchPage, isFetchingNextBranchPage])

  const employees = useMemo(() => {
    const uniqueEmployees = new Map<number, IEmployeeListItem>()

    const activeQueries = [
      shouldShowWorking ? workingEmployeesQuery.data : undefined,
      shouldShowResigned ? resignedEmployeesQuery.data : undefined,
      shouldShowAbsence ? absenceEmployeesQuery.data : undefined,
    ]

    activeQueries.forEach((queryData) => {
      queryData?.pages.forEach((page) => {
        page.items.forEach((employee) => {
          if (!uniqueEmployees.has(employee.id)) {
            uniqueEmployees.set(employee.id, employee)
          }
        })
      })
    })

    return Array.from(uniqueEmployees.values())
  }, [
    absenceEmployeesQuery.data,
    resignedEmployeesQuery.data,
    shouldShowAbsence,
    shouldShowResigned,
    shouldShowWorking,
    workingEmployeesQuery.data,
  ])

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

  const employeeDetails = useQueries({
    queries: employees.map((employee) => ({
      queryKey: ["employee-report-detail", employee.id],
      queryFn: () => getDetail(employee.id),
      staleTime: 5 * 60 * 1000,
      enabled: Boolean(employee.id),
    })),
  })

  const isEmployeesLoading =
    (shouldShowWorking && workingEmployeesQuery.isLoading) ||
    (shouldShowResigned && resignedEmployeesQuery.isLoading) ||
    (shouldShowAbsence && absenceEmployeesQuery.isLoading)

  const rows = useMemo<EmployeeReportRow[]>(() => {
    return employees
      .map((employee, index) => {
        const detail = employeeDetails[index]?.data as IGetEmployeeDetailResponse | null | undefined

        const stats = detail
          ? {
            total_revenue: detail.total_revenue ?? 0,
            total_orders: detail.total_orders ?? 0,
            customer_count: detail.customer_count ?? 0,
            customer_order_count: detail.customer_order_count ?? 0,
            total_service_qty: detail.total_service_qty ?? 0,
            total_product_qty: detail.total_product_qty ?? 0,
            total_voucher_qty: detail.total_voucher_qty ?? 0,
          }
          : EMPTY_STATS

        return {
          ...employee,
          ...stats,
          avg_revenue_per_order: stats.total_orders > 0 ? stats.total_revenue / stats.total_orders : 0,
          stats_loaded: typeof detail !== "undefined",
        }
      })
      .sort((left, right) => right.total_revenue - left.total_revenue)
  }, [employeeDetails, employees])

  const isStatsLoading = employeeDetails.some((query) => query.isLoading)

  const summary = useMemo(
    () =>
      rows.reduce(
        (accumulator, row) => {
          accumulator.totalRevenue += row.total_revenue
          accumulator.totalOrders += row.total_orders
          accumulator.totalCustomers += row.customer_count
          accumulator.totalItems += row.total_service_qty + row.total_product_qty + row.total_voucher_qty
          return accumulator
        },
        {
          totalRevenue: 0,
          totalOrders: 0,
          totalCustomers: 0,
          totalItems: 0,
        },
      ),
    [rows],
  )

  const selectedRow = useMemo(
    () => rows.find((row) => row.id === selectedEmployeeId) ?? null,
    [rows, selectedEmployeeId],
  )

  const selectedRank = useMemo(
    () => (selectedRow ? rows.findIndex((row) => row.id === selectedRow.id) + 1 : 0),
    [rows, selectedRow],
  )
  const participationDetailQuery = useGetEmployeeParticipationDetail(selectedEmployeeId ?? undefined, {
    enabled: Boolean(selectedRow),
  })

  useEffect(() => {
    if (selectedEmployeeId !== null && !selectedRow) {
      setSelectedEmployeeId(null)
    }
  }, [selectedEmployeeId, selectedRow])

  const handleResetFilters = () => {
    setSearchQuery("")
    setBranchFilter("all")
    setStatusFilter("all")
  }

  return (
    <div className="min-h-screen bg-slate-50 p-3 md:p-4">
      <div className="mx-auto max-w-7xl">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-3 py-3">
            <div className="flex flex-col gap-2 xl:flex-row xl:items-center xl:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <h1 className="text-lg font-bold text-slate-900">Báo cáo nhân viên</h1>
                  <span className="text-xs text-slate-500">
                    Hiển thị {formatCount(rows.length)} nhân viên
                    {isStatsLoading ? " • Đang tải thống kê..." : ""}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  Ưu tiên hiển thị danh sách tổng hợp toàn bộ nhân viên. Nhấn vào từng dòng để xem chi tiết.
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <div className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs">
                  <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="text-slate-600">Doanh thu:</span>
                  <span className="font-semibold text-slate-900">{formatCurrencyVND(summary.totalRevenue)}</span>
                </div>
                <div className="inline-flex items-center gap-1.5 rounded-md border border-blue-200 bg-blue-50 px-2 py-1 text-xs">
                  <ShoppingCart className="h-3.5 w-3.5 text-blue-600" />
                  <span className="text-slate-600">Đơn:</span>
                  <span className="font-semibold text-slate-900">{formatCount(summary.totalOrders)}</span>
                </div>
                <div className="inline-flex items-center gap-1.5 rounded-md border border-violet-200 bg-violet-50 px-2 py-1 text-xs">
                  <Users className="h-3.5 w-3.5 text-violet-600" />
                  <span className="text-slate-600">Khách:</span>
                  <span className="font-semibold text-slate-900">{formatCount(summary.totalCustomers)}</span>
                </div>
                <div className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-xs">
                  <Briefcase className="h-3.5 w-3.5 text-amber-600" />
                  <span className="text-slate-600">Lượt:</span>
                  <span className="font-semibold text-slate-900">{formatCount(summary.totalItems)}</span>
                </div>
              </div>
            </div>

            <div className="mt-2 grid gap-2 md:grid-cols-3 xl:grid-cols-[minmax(260px,1.2fr)_200px_200px_auto]">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Tìm theo mã, tên nhân viên"
                  className="h-9 pl-9 text-sm"
                />
              </div>

              <Select value={branchFilter} onValueChange={setBranchFilter}>
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue placeholder="Chọn chi nhánh" />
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

              <div className="flex gap-2">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="h-9 flex-1 text-sm">
                    <SelectValue placeholder="Trạng thái" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tất cả trạng thái</SelectItem>
                    <SelectItem value={String(EmployeeStatus.Working)}>Đang làm việc</SelectItem>
                    <SelectItem value={String(EmployeeStatus.Resigned)}>Đã nghỉ việc</SelectItem>
                    <SelectItem value={String(EmployeeStatus.Absence)}>Nghỉ phép / Vắng mặt</SelectItem>
                  </SelectContent>
                </Select>

                <Button variant="outline" onClick={handleResetFilters} className="h-9 shrink-0 bg-transparent px-3">
                  <RefreshCcw className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50">
                <tr className="border-b border-slate-200">
                  <th className="px-3 py-2.5 text-left text-xs font-semibold text-slate-600">Mã NV</th>
                  <th className="px-3 py-2.5 text-left text-xs font-semibold text-slate-600">Nhân viên</th>
                  <th className="px-3 py-2.5 text-left text-xs font-semibold text-slate-600">Chi nhánh</th>
                  <th className="px-3 py-2.5 text-left text-xs font-semibold text-slate-600">Chức vụ</th>
                  <th className="px-3 py-2.5 text-center text-xs font-semibold text-slate-600">Trạng thái</th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold text-slate-600">Tổng doanh thu</th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold text-slate-600">Đơn hàng</th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold text-slate-600">Khách hàng</th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold text-slate-600">Dịch vụ</th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold text-slate-600">Sản phẩm</th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold text-slate-600">Thẻ DV</th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold text-slate-600">Doanh thu TB/đơn</th>
                </tr>
              </thead>
              <tbody>
                {isEmployeesLoading ? (
                  <tr>
                    <td colSpan={12} className="px-4 py-8 text-center text-sm text-slate-500">
                      Đang tải danh sách nhân viên...
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={12} className="px-4 py-8 text-center text-sm text-slate-500">
                      Không có dữ liệu nhân viên phù hợp.
                    </td>
                  </tr>
                ) : (
                  rows.map((row, index) => (
                    <tr
                      key={row.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedEmployeeId(row.id)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault()
                          setSelectedEmployeeId(row.id)
                        }
                      }}
                      className={`border-b border-slate-100 outline-none transition-colors hover:bg-blue-50/60 focus-visible:bg-blue-50/60 ${
                        index % 2 === 0 ? "bg-white" : "bg-slate-50/50"
                      }`}
                    >
                      <td className="px-3 py-2.5 font-mono text-xs text-slate-600">{row.code || "—"}</td>
                      <td className="px-3 py-2.5">
                        <div className="text-sm font-semibold text-slate-900">{row.full_name}</div>
                        <div className="text-xs text-slate-500">{row.email || row.phone_number || "Chưa cập nhật"}</div>
                      </td>
                      <td className="px-3 py-2.5 text-sm text-slate-600">
                        <div className="inline-flex items-center gap-1.5">
                          <Building2 className="h-3.5 w-3.5 text-slate-400" />
                          <span>{row.branch_name || row.branches?.[0]?.branch_name || "Chưa cập nhật"}</span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-sm text-slate-600">{row.position_name || "Chưa cập nhật"}</td>
                      <td className="px-3 py-2.5 text-center">
                        <Badge variant="outline" className={`text-xs ${getStatusBadgeClass(row.employee_status)}`}>
                          {getEmployeeStatusLabel(row.employee_status)}
                        </Badge>
                      </td>
                      <td className="px-3 py-2.5 text-right text-sm font-semibold text-slate-900">
                        {row.stats_loaded ? formatCurrencyVND(row.total_revenue) : "..."}
                      </td>
                      <td className="px-3 py-2.5 text-right text-sm text-slate-600">
                        {row.stats_loaded ? formatCount(row.total_orders) : "..."}
                      </td>
                      <td className="px-3 py-2.5 text-right text-sm text-slate-600">
                        {row.stats_loaded ? formatCount(row.customer_count) : "..."}
                      </td>
                      <td className="px-3 py-2.5 text-right text-sm text-slate-600">
                        <div className="inline-flex items-center gap-1.5">
                          <Briefcase className="h-3.5 w-3.5 text-blue-500" />
                          <span>{row.stats_loaded ? formatCount(row.total_service_qty) : "..."}</span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-right text-sm text-slate-600">
                        <div className="inline-flex items-center gap-1.5">
                          <Package className="h-3.5 w-3.5 text-emerald-500" />
                          <span>{row.stats_loaded ? formatCount(row.total_product_qty) : "..."}</span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-right text-sm text-slate-600">
                        <div className="inline-flex items-center gap-1.5">
                          <CreditCard className="h-3.5 w-3.5 text-violet-500" />
                          <span>{row.stats_loaded ? formatCount(row.total_voucher_qty) : "..."}</span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-right text-sm font-medium text-slate-700">
                        {row.stats_loaded ? formatCurrencyVND(row.avg_revenue_per_order) : "..."}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <EmployeeReportDetailSheet
        row={selectedRow}
        rank={selectedRank}
        totalRevenueAllEmployees={summary.totalRevenue}
        participationDetail={participationDetailQuery.data}
        isParticipationLoading={participationDetailQuery.isLoading}
        open={Boolean(selectedRow)}
        onOpenChange={(open) => {
          if (!open) setSelectedEmployeeId(null)
        }}
      />
    </div>
  )
}
