"use client"

interface DebtSummaryCardProps {
  totalDebt: number
  orderCount: number
  formatCurrency: (amount: number) => string
}

interface PaymentSummaryCardProps {
  totalPaid: number
  paymentCount: number
  averageCycleDays?: number | null
  averageAmount?: number | null
  formatCurrency: (amount: number) => string
}

interface OrdersSummaryCardProps {
  totalAmount: number
  totalDebt: number
  orderCount: number
  formatCurrency: (amount: number) => string
}

export function DebtSummaryCard({ totalDebt, orderCount, formatCurrency }: DebtSummaryCardProps) {
  return (
    <div className="bg-gradient-to-r from-red-50 to-orange-50 border border-red-200 rounded-lg p-2.5 mb-3">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[10px] text-gray-600 mb-0.5">Tổng công nợ</p>
          <p className="text-lg font-bold text-red-600">{formatCurrency(totalDebt)}</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] text-gray-600 mb-0.5">Số đơn hàng</p>
          <p className="text-base font-bold text-gray-900">{orderCount}</p>
        </div>
      </div>
    </div>
  )
}

export function PaymentSummaryCard({
  totalPaid,
  paymentCount,
  averageCycleDays,
  averageAmount,
  formatCurrency,
}: PaymentSummaryCardProps) {
  return (
    <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-lg p-2.5 mb-3">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[10px] text-gray-600 mb-0.5">Tổng đã trả</p>
          <p className="text-lg font-bold text-emerald-600">{formatCurrency(totalPaid)}</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] text-gray-600 mb-0.5">Số lần trả</p>
          <p className="text-base font-bold text-gray-900">{paymentCount}</p>
        </div>
      </div>
      {(averageCycleDays != null || averageAmount != null) && (
        <div className="mt-1.5 text-[10px] text-gray-600 flex items-center justify-between gap-2">
          <span>
            {averageCycleDays != null ? `Chu kỳ TB: ${averageCycleDays.toFixed(1)} ngày` : "Chu kỳ TB: -"}
          </span>
          <span>{averageAmount != null ? `TB/lần: ${formatCurrency(averageAmount)}` : "TB/lần: -"}</span>
        </div>
      )}
    </div>
  )
}

export function OrdersSummaryCard({
  totalAmount,
  totalDebt,
  orderCount,
  formatCurrency,
}: OrdersSummaryCardProps) {
  return (
    <div className="bg-gradient-to-r from-blue-50 to-sky-50 border border-blue-200 rounded-lg p-2.5 mb-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] text-gray-600 mb-0.5">Tổng tiền đơn hàng</p>
          <p className="text-lg font-bold text-blue-600">{formatCurrency(totalAmount)}</p>
        </div>
        <div>
          <p className="text-[10px] text-gray-600 mb-0.5">Còn nợ</p>
          <p className="text-base font-bold text-red-600">{formatCurrency(totalDebt)}</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] text-gray-600 mb-0.5">Số đơn</p>
          <p className="text-base font-bold text-gray-900">{orderCount}</p>
        </div>
      </div>
    </div>
  )
}
