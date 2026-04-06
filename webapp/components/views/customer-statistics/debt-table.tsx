"use client"

import { useEffect, useState } from "react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { useDebtStatistics } from "@/queries/useCustomers"

interface DebtTableFilters {
  textSearch: string
  branchId: string
  fromDate: Date | null
  toDate: Date | null
  dateMode: "order_date" | "payment_date"
  sortBy: "amount" | "date" | "name"
  isDescending: boolean
}

interface DebtSummary {
  totalCount: number
  totalAmount: number
  loading: boolean
}

interface CustomerDebtTableProps {
  filters: DebtTableFilters
  pageSize: number
  onSelectCustomer: (customer: { id: number; name: string }) => void
  onSummaryChange: (summary: DebtSummary) => void
}

export function CustomerDebtTable({ filters, pageSize, onSelectCustomer, onSummaryChange }: CustomerDebtTableProps) {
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

  const { data: debtData, isLoading: debtLoading } = useDebtStatistics({
    page_index: pageIndex,
    page_size: pageSize,
    text_search: filters.textSearch || undefined,
    branch_id: filters.branchId ? Number(filters.branchId) : undefined,
    from_date: filters.fromDate ? filters.fromDate.toISOString() : undefined,
    to_date: filters.toDate ? filters.toDate.toISOString() : undefined,
    date_mode: filters.dateMode,
    sort_by: filters.sortBy,
    is_descending: filters.isDescending,
  })

  useEffect(() => {
    onSummaryChange({
      totalCount: debtData?.total_count || 0,
      totalAmount: debtData?.total_debt || 0,
      loading: debtLoading,
    })
  }, [debtData, debtLoading, onSummaryChange])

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

  const getPaymentCountDisplay = (item: any) => {
    const value =
      item?.payment_count ?? item?.payments_count ?? item?.total_payments ?? item?.payment_times ?? item?.paid_times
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
          <thead className="bg-rose-50 text-rose-800 border-b border-rose-100">
            <tr>
              <th className="px-5 py-3 text-left text-sm font-bold">Khách hàng</th>
              <th className="px-5 py-3 text-left text-sm font-bold">Mã KH</th>
              <th className="px-5 py-3 text-left text-sm font-bold">SĐT</th>
              <th className="px-5 py-3 text-right text-sm font-bold">Tổng công nợ</th>
              <th className="px-5 py-3 text-center text-sm font-bold">Số đơn</th>
              <th className="px-5 py-3 text-center text-sm font-bold">Số lần trả nợ</th>
              <th className="px-5 py-3 text-center text-sm font-bold">Lần gần nhất</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {debtLoading ? (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-sm text-slate-500">
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-8 h-8 border-4 border-red-200 border-t-red-600 rounded-full animate-spin" />
                    <span>Đang tải dữ liệu...</span>
                  </div>
                </td>
              </tr>
            ) : debtData?.items.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-sm text-slate-500">
                  Không có dữ liệu
                </td>
              </tr>
            ) : (
              debtData?.items.map((item, idx) => (
                <tr
                  key={item.customer_id}
                  className={`cursor-pointer hover:bg-rose-50/60 transition-colors ${idx % 2 === 0 ? "bg-white" : "bg-slate-50/40"}`}
                  onClick={() => onSelectCustomer({ id: item.customer_id, name: item.full_name })}
                >
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <Avatar className="w-9 h-9 border border-rose-200">
                        <AvatarFallback className="bg-rose-500 text-white text-xs font-bold">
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
                    <span className="font-semibold text-sm text-rose-600 bg-rose-50 px-3 py-1 rounded-md border border-rose-200">
                      {formatCurrency(item.amount)}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-center">
                    <span className="text-xs text-slate-700 bg-slate-100 px-2.5 py-1 rounded-md font-medium">
                      {getOrderCountDisplay(item)}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-center">
                    <span className="text-xs text-slate-700 bg-slate-100 px-2.5 py-1 rounded-md font-medium">
                      {getPaymentCountDisplay(item)}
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

      {debtData && debtData.total_pages > 1 && (
        <div className="flex items-center justify-between px-5 py-3 bg-slate-50 border-t border-slate-200">
          <div className="text-sm text-slate-700 font-medium">
            Trang <span className="font-bold text-blue-600">{debtData.page_index}</span> / {debtData.total_pages} •{" "}
            <span className="font-bold text-red-600">{debtData.total_count}</span> khách hàng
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
              disabled={pageIndex === debtData.total_pages}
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
