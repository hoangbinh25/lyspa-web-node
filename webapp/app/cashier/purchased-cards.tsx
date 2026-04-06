"use client";

import { Button } from "@/components/ui/button";
import { useGetCustomerVouchers } from "@/queries/voucher";
import { OwnershipStatus } from "@/lib/types/enum";
import { CardType, getVoucherRemainingUses } from "@/lib/types/voucher";
import { CreditCard, Layers } from "lucide-react";
import { formatCurrencyVND } from "@/lib/utils/currency";
import { useMemo } from "react";
import { toast } from "sonner";

import type { IUsedVoucher } from "@/lib/api/voucher";

interface PurchasedCardsProps {
  selectedCustomer?: any;
  searchTerm?: string;
  branchId?: number | null;
  onUseCards?: (card: IUsedVoucher) => void;
}

export function PurchasedCards({
  selectedCustomer,
  searchTerm = "",
  branchId,
  onUseCards,
}: PurchasedCardsProps) {
  const { data: customerVouchers, isLoading } = useGetCustomerVouchers(
    selectedCustomer?.id,
    {
      page_size: 20,
      ownership_status: OwnershipStatus.Purchased,
    }
  );

  const normalizedSearch = searchTerm.trim().toLowerCase();
  const cards = useMemo(() => {
    const items = customerVouchers?.items || [];
    if (!normalizedSearch) return items;
    return items;
  }, [customerVouchers, normalizedSearch]);

  if (!selectedCustomer?.id) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-center bg-gray-50/50 rounded-lg">
        <CreditCard className="w-12 h-12 text-gray-300 mb-2" />
        <p className="text-sm text-gray-500">Vui lòng chọn khách hàng</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-sm text-gray-500">Đang tải...</div>
      </div>
    );
  }

  if (cards.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-center bg-gray-50/50 rounded-lg">
        <CreditCard className="w-12 h-12 text-gray-300 mb-2" />
        <p className="text-sm text-gray-500">Không tìm thấy thẻ đã mua</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 min-[1800px]:grid-cols-3">
        {cards.map((card) => {
          const comboSummary =
            card.type === CardType.Combo
              ? {
                  totalServices: card.services?.length ?? 0,
                  remainingServices:
                    card.services?.filter(
                      (service) =>
                        (service.remaining_quantity ?? service.quantity ?? 0) > 0,
                    ).length ?? 0,
                  totalQuantity:
                    card.services?.reduce(
                      (sum, service) =>
                        sum +
                        (service.initial_quantity ?? service.quantity ?? 0),
                      0,
                    ) ?? 0,
                  remainingQuantity:
                    card.services?.reduce(
                      (sum, service) =>
                        sum +
                        (service.remaining_quantity ?? service.quantity ?? 0),
                      0,
                    ) ?? 0,
                }
              : null
          const typeLabel =
            card.type === CardType.ByUsageCount
              ? "Thẻ lượt"
              : card.type === CardType.Combo
                ? "Combo"
                : card.type === CardType.ByAmount
                  ? "Thẻ tiền"
                  : card.type_name || "Thẻ"
          const isMoneyCard =
            card.type === CardType.ByAmount ||
            String(card.type_name || "").toLowerCase().includes("tiền")
          const remainingAmount = Number(card.remaining_balance || 0)
          const remainingUses = getVoucherRemainingUses(card)
          const isCombo = card.type === CardType.Combo
          const isExpired = card.expire_at
            ? (() => {
                const expireAt = new Date(card.expire_at)
                const endOfDay = new Date(
                  expireAt.getFullYear(),
                  expireAt.getMonth(),
                  expireAt.getDate() + 1
                ).getTime()
                return Date.now() >= endOfDay
              })()
            : false
          const isCardDepleted = isMoneyCard
            ? remainingAmount <= 0
            : isCombo
              ? (comboSummary?.remainingQuantity ?? 0) <= 0
              : remainingUses <= 0
          const isDisabled = isCardDepleted || isExpired
          const buttonLabel = isExpired
            ? "Hết hạn"
            : isMoneyCard
              ? "Hết tiền"
              : isCombo
                ? "Hết quyền lợi"
                : "Hết lượt"
          return (
            <div
              key={card.id}
              className={`bg-white rounded-lg border border-gray-200 p-2.5 shadow-xs hover:shadow transition-all ${
                isDisabled ? "opacity-60 pointer-events-none" : ""
              }`}
            >
            <div className="flex items-start gap-2">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center text-white font-bold text-xs">
                {card.type === CardType.Combo ? <Layers className="w-4 h-4" /> : <CreditCard className="w-4 h-4" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm text-gray-900 leading-tight truncate">
                  {card.voucher_name}
                </div>
                <div className="text-[11px] text-gray-600 flex items-center gap-1 mt-0.5">
                  <span className="px-1.5 py-0.5 bg-gray-100 rounded border text-gray-600">
                    {card.code}
                  </span>
                  <span className="px-1.5 py-0.5 bg-blue-50 border border-blue-200 rounded text-blue-700 font-semibold text-[10px]">
                    {typeLabel}
                  </span>
                  {isExpired && (
                    <span className="px-1.5 py-0.5 bg-red-50 border border-red-200 rounded text-red-700 text-[10px] font-semibold">
                      Hết hạn
                    </span>
                  )}
                  {card.branch_name && (
                    <span className="px-1.5 py-0.5 bg-amber-50 border border-amber-200 rounded text-amber-700 text-[10px]">
                      {card.branch_name}
                    </span>
                  )}
                </div>
                <div className="mt-1 text-xs text-gray-600 flex items-center justify-between">
                  <span>
                    Còn lại:{" "}
                    <span className="font-semibold text-gray-900">
                      {isMoneyCard
                        ? formatCurrencyVND(remainingAmount)
                        : isCombo
                          ? comboSummary && comboSummary.totalQuantity > 0
                            ? `${comboSummary.remainingQuantity}/${comboSummary.totalQuantity} buổi`
                            : "0 buổi"
                          : `${remainingUses} lần`}
                    </span>
                  </span>
                  <span className="text-green-600 font-semibold">
                    {formatCurrencyVND(card.price || 0)}
                  </span>
                </div>
              </div>
            </div>
            <Button
              className="mt-2 w-full h-8 text-xs bg-blue-600 hover:bg-blue-700 text-white"
              onClick={() => {
                if (isMoneyCard) {
                  toast.error("Chỉ có thể sử dụng khi thanh toán");
                  return;
                }
                onUseCards?.(card);
              }}
              disabled={isDisabled}
            >
              {isDisabled ? buttonLabel : "Sử dụng"}
            </Button>
          </div>
          )
        })}
      </div>
    </div>
  );
}
