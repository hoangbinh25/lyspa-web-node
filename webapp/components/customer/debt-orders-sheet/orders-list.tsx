"use client"

import { format } from "date-fns"
import { vi } from "date-fns/locale"
import { Calendar, FileText, MapPin, User } from "lucide-react"

interface OrdersListProps {
  orders: any[]
  mode: "debt" | "orders"
  showOrderDetails: boolean
  formatCurrency: (amount: number) => string
  onSelectOrder: (order: any) => void
}

export function OrdersList({
  orders,
  mode,
  showOrderDetails,
  formatCurrency,
  onSelectOrder,
}: OrdersListProps) {
  return (
    <div className="space-y-1.5">
      {orders.map((order: any) => {
        const grandTotal = Number(order?.grand_total || 0)
        const paidTotal = Number(order?.paid_total || 0)
        const debtRemaining = order.debt_remaining ?? Math.max(0, grandTotal - paidTotal)
        const hasDebt = debtRemaining > 0

        return (
          <div
            key={order.id ?? order.order_id}
            className={`bg-white border border-gray-200 rounded-lg p-2.5 transition-shadow ${
              showOrderDetails ? "hover:shadow-sm cursor-pointer hover:border-blue-300 group" : ""
            }`}
            onClick={() => (showOrderDetails ? onSelectOrder(order) : undefined)}
          >
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex-1 min-w-0">
                <div className="mb-1 flex items-center gap-1.5">
                  <FileText className="w-3 h-3 text-blue-600" />
                  <span className="font-semibold text-gray-900 text-[13px]">{order.code || order.order_code}</span>
                  {mode === "debt" && (
                    <span className="text-[9px] font-medium px-1.5 py-0.5 rounded bg-red-50 text-red-600 border border-red-100 uppercase tracking-tight">
                      Nợ
                    </span>
                  )}
                  {mode === "orders" && (
                    <span
                      className={`text-[9px] font-medium px-1.5 py-0.5 rounded uppercase tracking-tight ${
                        hasDebt
                          ? "bg-red-50 text-red-600 border border-red-100"
                          : "bg-emerald-50 text-emerald-600 border border-emerald-100"
                      }`}
                    >
                      {hasDebt ? "Còn nợ" : "Đã trả"}
                    </span>
                  )}
                </div>

                <div className="space-y-0.5 text-[11px]">
                  <div className="flex items-center gap-1.5 text-gray-500">
                    <Calendar className="w-2.5 h-2.5" />
                    <span>
                      {order.created_date
                        ? format(new Date(order.created_date), "dd/MM/yyyy HH:mm", { locale: vi })
                        : "—"}
                    </span>
                  </div>

                  {order.branch_name && (
                    <div className="flex items-center gap-1.5 text-gray-500">
                      <MapPin className="w-2.5 h-2.5" />
                      <span className="truncate">{order.branch_name}</span>
                    </div>
                  )}

                  {order.created_by_name && (
                    <div className="flex items-center gap-1.5 text-gray-500">
                      <User className="w-2.5 h-2.5" />
                      <span className="truncate">TN: {order.created_by_name}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="text-right flex-shrink-0">
                <div className="flex flex-col items-end gap-0.5">
                  <div className="text-[10px] text-gray-400">Còn nợ</div>
                  <div className="font-bold text-red-600 text-[14px]">{formatCurrency(debtRemaining)}</div>
                </div>
                <div className="mt-1 text-[10px] text-gray-400 flex flex-col items-end gap-0.5">
                  <span>Tổng: {formatCurrency(grandTotal)}</span>
                  <span>
                    Đã trả: <span className="text-emerald-600 font-medium">{formatCurrency(paidTotal)}</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
