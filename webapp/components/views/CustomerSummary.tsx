import type React from "react"
import { useCustomerDashboard } from "@/queries/useCustomers"
import { Gift, UserPlus, Users } from "lucide-react"

export const CustomerSummary = () => {
  const { data: customerDashboard, isLoading } = useCustomerDashboard()

  return (
    <div className="grid grid-cols-2 gap-1 xl:grid-cols-4">
      <SummaryCard
        title="Tổng số khách hàng"
        count={customerDashboard?.total_customers || 0}
        trailingIcon={<Users className="w-3.5 h-3.5 text-blue-600" />}
      />
      <SummaryCard
        title="Khách hàng mới hôm nay"
        count={customerDashboard?.new_customers || 0}
        trailingIcon={<UserPlus className="w-3.5 h-3.5 text-emerald-600" />}
      />
      <SummaryCard
        title="Khách hàng sinh nhật hôm nay"
        count={customerDashboard?.daily_birth_customers || 0}
        trailingIcon={<Gift className="w-3.5 h-3.5 text-pink-600" />}
      />
      <SummaryCard
        title="Khách hàng sinh nhật tháng này"
        count={customerDashboard?.monthly_birth_customers || 0}
        trailingIcon={<Gift className="w-3.5 h-3.5 text-purple-600" />}
      />
    </div>
  )
}

const SummaryCard = ({
  title,
  count,
  trailingIcon,
  className,
}: {
  title: string
  count: number
  trailingIcon?: React.ReactNode
  className?: string
}) => {
  return (
    <div
      className={`flex min-h-[56px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 shadow-sm ${className}`}
    >
      <div className="flex-1 min-w-0">
        <div className="mb-0.5 truncate text-[10px] font-medium text-slate-500">{title}</div>
        <div className="text-base font-semibold text-slate-900">
          {count}
        </div>
      </div>
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-slate-50">
        {trailingIcon}
      </div>
    </div>
  )
}
