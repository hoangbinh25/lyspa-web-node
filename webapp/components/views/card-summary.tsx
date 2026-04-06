import type React from "react";
import { useGetVoucherOverview } from "@/queries/voucher";
import { DollarSign, Users } from "lucide-react";

export const CardSummary = () => {
  const { data: voucherOverview } = useGetVoucherOverview();
  

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 lg:gap-3">
      <SummaryCard
        title="Số khách hàng dùng thẻ"
        count={voucherOverview?.items?.active_card_customer_count || 0}
        trailingIcon={
          <Users className="w-3 h-3 lg:w-4 lg:h-4 text-[#ff0000]" />
        }
      />
      <SummaryCard
        title="Tổng giá trị thẻ tiền"
        count={Number(
          voucherOverview?.items?.total_money_card_value || 0
        ).toLocaleString("vi-VN", {
          style: "currency",
          currency: "VND",
        })}
        trailingIcon={
          <DollarSign className="w-3 h-3 lg:w-4 lg:h-4 text-[#ff0000]" />
        }
      />
      <SummaryCard
        title="Tổng giá trị thẻ số lần"
        count={Number(
          voucherOverview?.items?.total_visit_card_value || 0
        ).toLocaleString("vi-VN", {
          style: "currency",
          currency: "VND",
        })}
        trailingIcon={
          <DollarSign className="w-3 h-3 lg:w-4 lg:h-4 text-[#ff0000]" />
        }
      />
      <SummaryCard
        title="Tổng giá trị thẻ combo"
        //format to vnd
        count={Number(
          voucherOverview?.items?.total_combo_card_value || 0
        ).toLocaleString("vi-VN", {
          style: "currency",
          currency: "VND",
        })}
        trailingIcon={
          <DollarSign className="w-3 h-3 lg:w-4 lg:h-4 text-[#ff0000]" />
        }
      />
    </div>
  );
};

const SummaryCard = ({
  title,
  count,
  trailingIcon,
  className,
}: {
  title: string;
  count: number | string;
  trailingIcon?: React.ReactNode;
  className?: string;
}) => {
  return (
    <div
      className={`bg-white/60 backdrop-blur-sm p-2 lg:p-3 rounded-xl shadow-sm border border-white/20 flex items-center ${className}`}
    >
      <div className="flex-1 min-w-0">
        <div className="text-[#888888] text-xs mb-0.5 lg:mb-1 leading-tight">
          {title}
        </div>
        <div className="text-sm lg:text-base font-bold text-[#323130] truncate">
          {count}
        </div>
      </div>
      <div className="flex-shrink-0 ml-2">{trailingIcon}</div>
    </div>
  );
};
