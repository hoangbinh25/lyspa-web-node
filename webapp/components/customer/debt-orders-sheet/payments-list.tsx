"use client"

import type { OrderDetailPanelPaymentContext } from "@/components/orders/order-detail-panel"
import { PaymentMethod } from "@/lib/types/enum"
import { format } from "date-fns"
import { vi } from "date-fns/locale"
import {
  Banknote,
  Calendar,
  CreditCard,
  MapPin,
  Receipt,
  User,
  Wallet,
} from "lucide-react"

interface PaymentsListProps {
  payments: any[]
  formatCurrency: (amount: number) => string
  onSelectOrderId: (
    orderId: number,
    orderCode?: string,
    selectedPaymentContext?: OrderDetailPanelPaymentContext,
  ) => void
}

export function PaymentsList({ payments, formatCurrency, onSelectOrderId }: PaymentsListProps) {
  const getPaymentMethodInfo = (payment: any) => {
    if (payment?.is_money_voucher_payment || payment?.customer_voucher_id || payment?.method_text === "Thẻ tiền") {
      return { icon: Wallet, color: "text-emerald-700", bg: "bg-emerald-50", label: "Thẻ tiền" }
    }

    const method = payment?.method ?? payment?.payment_method
    const methodNum = typeof method === "string" ? Number.parseInt(method) : method
    switch (methodNum) {
      case PaymentMethod.Cash:
        return { icon: Banknote, color: "text-green-600", bg: "bg-green-50", label: "Tiền mặt" }
      case PaymentMethod.BankTransfer:
        return { icon: Wallet, color: "text-purple-600", bg: "bg-purple-50", label: "Chuyển khoản" }
      case PaymentMethod.CreditCard:
        return { icon: CreditCard, color: "text-blue-600", bg: "bg-blue-50", label: "Thẻ tín dụng" }
      case PaymentMethod.DigitalWallet:
        return { icon: Wallet, color: "text-pink-600", bg: "bg-pink-50", label: "Ví điện tử" }
      case PaymentMethod.Multiple:
        return { icon: Receipt, color: "text-slate-600", bg: "bg-slate-50", label: "Nhiều hình thức" }
      default:
        return { icon: Receipt, color: "text-gray-600", bg: "bg-gray-50", label: "Khác" }
    }
  }

  return (
    <div className="space-y-1.5">
      {payments.map((payment: any, index: number) => {
        const methodInfo = getPaymentMethodInfo(payment)
        const debtNote = payment.note_text === "Trả nợ" || payment.is_debt_repayment ? "Trả nợ" : null
        const paymentOrderId = payment.order_id ?? payment.order?.order_id ?? payment.order?.id
        const canOpenOrder =
          typeof paymentOrderId === "number" && Number.isFinite(paymentOrderId) && paymentOrderId > 0

        return (
          <div
            key={payment.payment_id ?? `payment-${index}`}
            className={`rounded-lg border border-slate-200 bg-white px-2.5 py-2 shadow-[0_1px_0_rgba(17,24,39,0.04)] transition-colors ${
              canOpenOrder ? "cursor-pointer hover:border-cyan-200 hover:bg-cyan-50/40" : ""
            }`}
            onClick={() => {
              if (!canOpenOrder) return
              onSelectOrderId(Number(paymentOrderId), payment.order_code, {
                paymentId:
                  typeof payment.payment_id === "number" ? payment.payment_id : null,
                paymentDate: payment.payment_date || payment.created_date || null,
                methodLabel: payment.method_text || methodInfo.label,
                amount: Number(payment.amount || 0),
                isDebtRepayment: Boolean(payment.is_debt_repayment),
                noteText: payment.note_text || payment.note || null,
              })
            }}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="truncate text-[13px] font-semibold text-slate-900">
                    {payment.order_code ? `#${payment.order_code}` : `Thanh toán #${index + 1}`}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${methodInfo.bg} ${methodInfo.color}`}
                  >
                    <methodInfo.icon className="h-3 w-3" />
                    {payment.method_text || methodInfo.label}
                  </span>
                  {debtNote && (
                    <span className="inline-flex items-center rounded-md border border-red-200 bg-red-50 px-1.5 py-0.5 text-[10px] font-semibold text-red-600">
                      {debtNote}
                    </span>
                  )}
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] text-slate-500">
                  <div className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    <span>
                      {payment.payment_date || payment.created_date
                        ? format(new Date(payment.payment_date || payment.created_date), "EEEE, dd/MM/yyyy 'lúc' HH:mm", {
                            locale: vi,
                          })
                        : "—"}
                    </span>
                  </div>

                  {payment.created_by_name && (
                    <div className="flex items-center gap-1">
                      <User className="h-3 w-3" />
                      <span>Thu ngân: {payment.created_by_name}</span>
                    </div>
                  )}

                  {payment.branch_name && (
                    <div className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      <span>{payment.branch_name}</span>
                    </div>
                  )}
                </div>

                {payment.note && (
                  <p className="mt-1 truncate text-[10px] italic text-slate-500">
                    "{payment.note}"
                  </p>
                )}
              </div>

              <div className="shrink-0 text-right">
                <div className="text-[14px] font-bold text-emerald-700">
                  +{formatCurrency(payment.amount || 0)}
                </div>
                {canOpenOrder && (
                  <div className="mt-0.5 text-[10px] font-medium text-cyan-700">
                    Xem hóa đơn
                  </div>
                )}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
