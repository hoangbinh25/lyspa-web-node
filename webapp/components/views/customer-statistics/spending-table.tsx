"use client"

import { useEffect, useMemo, useState } from "react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { useSpendingStatistics } from "@/queries/useCustomers"

interface SpendingTableFilters {
  textSearch: string
  branchId: string
  fromDate: Date | null
  toDate: Date | null
  dateMode: "order_date" | "payment_date"
  sortBy: "amount" | "date" | "name"
  isDescending: boolean
}

interface SpendingSummary {
  totalCount: number
  totalAmount: number
  totalPaid: number
  loading: boolean
}

interface CustomerSpendingTableProps {
  filters: SpendingTableFilters
  pageSize: number
  onSelectCustomer: (customer: { id: number; name: string }) => void
  onSummaryChange: (summary: SpendingSummary) => void
}

export function CustomerSpendingTable({
  filters,
  pageSize,
  onSelectCustomer,
  onSummaryChange,
}: CustomerSpendingTableProps) {
  const [pageIndex, setPageIndex] = useState(1)

  useEffect(() => {
    setPageIndex(1)
  }, [
    filters.textSearch,
    filters.branchId,
    filters.fromDate,
    filters.toDate,
    filters.dateMode,
    filters.sortBy,
    filters.isDescending,
  ])

  const { data: spendingGrandData, isLoading: spendingGrandLoading } = useSpendingStatistics({
    page_index: pageIndex,
    page_size: pageSize,
    text_search: filters.textSearch || undefined,
    branch_id: filters.branchId ? Number(filters.branchId) : undefined,
    from_date: filters.fromDate ? filters.fromDate.toISOString() : undefined,
    to_date: filters.toDate ? filters.toDate.toISOString() : undefined,
    amount_mode: "grand_total",
    date_mode: filters.dateMode,
    sort_by: filters.sortBy,
    is_descending: filters.isDescending,
  })

  const { data: spendingPaidData } = useSpendingStatistics({
    page_index: pageIndex,
    page_size: pageSize,
    text_search: filters.textSearch || undefined,
    branch_id: filters.branchId ? Number(filters.branchId) : undefined,
    from_date: filters.fromDate ? filters.fromDate.toISOString() : undefined,
    to_date: filters.toDate ? filters.toDate.toISOString() : undefined,
    amount_mode: "paid_total",
    date_mode: filters.dateMode,
    sort_by: filters.sortBy,
    is_descending: filters.isDescending,
  })

  useEffect(() => {
    onSummaryChange({
      totalCount: spendingGrandData?.total_count || 0,
      totalAmount: spendingGrandData?.total_amount || 0,
      totalPaid: spendingPaidData?.total_amount || 0,
      loading: spendingGrandLoading,
    })
  }, [spendingGrandData, spendingPaidData, spendingGrandLoading, onSummaryChange])

  const paidAmountMap = useMemo(
    () => new Map((spendingPaidData?.items || []).map((item) => [item.customer_id, item.amount])),
    [spendingPaidData?.items],
  )

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("vi-VN").format(amount) + " đ"
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    })
  }

  const getOrderCountDisplay = (item: any) => {
    const value = item?.order_count ?? item?.orders_count ?? item?.total_orders ?? item?.order_total ?? item?.orders
    return typeof value === "number" ? value : "-"
  }

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .substring(0, 2)
  }

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-emerald-50 text-emerald-800 border-b border-emerald-100">
            <tr>
              <th className="px-5 py-3 text-left text-sm font-bold">Khách hàng</th>
              <th className="px-5 py-3 text-left text-sm font-bold">Mã KH</th>
              <th className="px-5 py-3 text-left text-sm font-bold">SĐT</th>
              <th className="px-5 py-3 text-right text-sm font-bold">Tổng chi tiêu</th>
              <th className="px-5 py-3 text-right text-sm font-bold">Chi tiêu thực tế</th>
              <th className="px-5 py-3 text-center text-sm font-bold">Số đơn</th>
              <th className="px-5 py-3 text-center text-sm font-bold">Lần gần nhất</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {spendingGrandLoading ? (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-sm text-slate-500">
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-8 h-8 border-4 border-green-200 border-t-green-600 rounded-full animate-spin" />
                    <span>Đang tải dữ liệu...</span>
                  </div>
                </td>
              </tr>
            ) : spendingGrandData?.items.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-sm text-slate-500">
                  Không có dữ liệu
                </td>
              </tr>
            ) : (
              spendingGrandData?.items.map((item, idx) => (
                <tr
                  key={item.customer_id}
                  className={`cursor-pointer hover:bg-emerald-50/60 transition-colors ${idx % 2 === 0 ? "bg-white" : "bg-slate-50/40"}`}
                  onClick={() => onSelectCustomer({ id: item.customer_id, name: item.full_name })}
                >
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <Avatar className="w-9 h-9 border border-emerald-200">
                        <AvatarFallback className="bg-emerald-500 text-white text-xs font-bold">
                          {getInitials(item.full_name)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="font-semibold text-sm text-slate-900">{item.full_name}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="text-xs text-slate-600 font-mono bg-slate-100 px-2 py-1 rounded">
                      {item.customer_code}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-sm text-slate-700 font-medium">{item.phone_number}</td>
                  <td className="px-5 py-3.5 text-right">
                    <span className="font-semibold text-sm text-emerald-600 bg-emerald-50 px-3 py-1 rounded-md border border-emerald-200">
                      {formatCurrency(item.amount)}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <span className="font-semibold text-sm text-blue-600 bg-blue-50 px-3 py-1 rounded-md border border-blue-200">
                      {formatCurrency(paidAmountMap.get(item.customer_id) || 0)}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-center">
                    <span className="text-xs text-slate-700 bg-slate-100 px-2.5 py-1 rounded-md font-medium">
                      {getOrderCountDisplay(item)}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-center">
                    <span className="text-xs text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md font-medium">
                      {formatDate(item.last_date)}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {spendingGrandData && spendingGrandData.total_pages > 1 && (
        <div className="flex items-center justify-between px-5 py-3 bg-slate-50 border-t border-slate-200">
          <div className="text-sm text-slate-700 font-medium">
            Trang <span className="font-bold text-blue-600">{spendingGrandData.page_index}</span> /{" "}
            {spendingGrandData.total_pages} •{" "}
            <span className="font-bold text-green-600">{spendingGrandData.total_count}</span> khách hàng
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              className="h-8 px-3 text-sm font-medium bg-white hover:bg-blue-50 border-slate-300 disabled:opacity-50 rounded-md shadow-sm"
              disabled={pageIndex === 1}
              onClick={() => setPageIndex(pageIndex - 1)}
            >
              Trang trước
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-8 px-3 text-sm font-medium bg-white hover:bg-blue-50 border-slate-300 disabled:opacity-50 rounded-md shadow-sm"
              disabled={pageIndex === spendingGrandData.total_pages}
              onClick={() => setPageIndex(pageIndex + 1)}
            >
              Trang sau
            </Button>
          </div>
        </div>
      )}
    </>
  )
}
