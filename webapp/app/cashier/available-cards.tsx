"use client";

import { useGetVouchers } from "@/queries/voucher";
import { formatCurrencyVND } from "@/lib/utils/currency";
import { CreditCard, Layers, Plus, Package } from "lucide-react";
import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import type { IVoucherItem } from "@/lib/api/voucher";
import { CardType, getVoucherInitialUses } from "@/lib/types/voucher";

interface AvailableCardsProps {
  customerId: number;
  searchTerm?: string;
  branchId?: number | null;
  onSelect: (voucher: IVoucherItem) => void;
}

export function AvailableCards({
  customerId,
  searchTerm = "",
  branchId,
  onSelect,
}: AvailableCardsProps) {
  const { data: vouchers, isLoading } = useGetVouchers({
    page_size: 50,
    text_search: searchTerm,
  });

  // Filter vouchers that are "being assigned" (available to buy)
  const cards = useMemo(
    () => vouchers?.pages?.flatMap((page) => page.items) || [],
    [vouchers],
  );

  if (!customerId) {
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
        <p className="text-sm text-gray-500">Không tìm thấy thẻ nào</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 min-[1800px]:grid-cols-3">
      {cards.map((card) => (
        <div
          key={card.id}
          className="bg-white rounded-lg border border-gray-200 p-2.5 hover:shadow-md transition-all duration-200 flex flex-col h-full"
        >
          <div className="mb-2 flex-1">
            <div className="flex items-start justify-between gap-2 mb-1">
              <h4
                className="font-semibold text-sm text-gray-900 line-clamp-2 leading-tight"
                title={card.name}
              >
                {card.name}
              </h4>
            </div>

            <div className="flex items-center gap-1 mb-1.5">
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-100 text-gray-600 font-medium whitespace-nowrap">
                {card.code}
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 font-medium whitespace-nowrap truncate max-w-[80px]">
                {card.type === CardType.ByUsageCount
                  ? "Thẻ lần"
                  : card.type === CardType.ByAmount
                    ? "Thẻ tiền"
                    : "Combo"}
              </span>
            </div>

            <div className="space-y-1.5 mt-2">
              {card.type !== CardType.Combo && (
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5 text-gray-500">
                    <Package className="w-3 h-3" />
                    <span>Hạn mức:</span>
                  </div>
                  <span className="font-medium text-gray-900">
                    {card.type === CardType.ByUsageCount
                      ? `${getVoucherInitialUses(card)} lần`
                      : formatCurrencyVND(card.amount || 0)}
                  </span>
                </div>
              )}
              {card.type === CardType.Combo && (
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5 text-gray-500">
                    <Layers className="w-3 h-3" />
                    <span>Gồm:</span>
                  </div>
                  <span className="font-medium text-gray-900">
                    {card.combo_items?.length || card.services?.length || 0}{" "}
                    dịch vụ
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 text-gray-500">
                  <CreditCard className="w-3 h-3" />
                  <span>Giá bán:</span>
                </div>
                <span className="text-green-600 font-semibold">
                  {formatCurrencyVND(card.price)}
                </span>
              </div>
            </div>
          </div>

          <Button
            size="sm"
            onClick={() => onSelect(card)}
            className="w-full bg-[#4a90e2] hover:bg-[#3f7bc0] text-white text-xs h-8 shadow-sm"
          >
            <Plus className="w-3.5 h-3.5 mr-1" />
            Thêm
          </Button>
        </div>
      ))}
    </div>
  );
}
