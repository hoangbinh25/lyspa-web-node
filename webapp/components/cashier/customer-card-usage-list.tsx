"use client";

import { Input } from "@/components/ui/input";
import { IQueryUsedVoucher } from "@/lib/api/voucher";
import { formatCurrencyVND } from "@/lib/utils/currency";
import { getDateTime } from "@/lib/utils/time";
import { CardType, getVoucherInitialUses, getVoucherRemainingUses, getVoucherUsedUses } from "@/lib/types/voucher";
import { useGetUsedVouchers } from "@/queries/voucher";
import { Calendar, CreditCard, Search, User } from "lucide-react";
import { useState } from "react";

export function CustomerCardUsageList() {
  // const [filterStatus, setFilterStatus] = useState<
  //   "all" | "active" | "expired" | "nearly_expired"
  // >("all");

  const [searchParams, setSearchParams] = useState<IQueryUsedVoucher>({
    page_size: 10,
  });

  const { data: usedCards } = useGetUsedVouchers(searchParams, {
    enabled: true,
  });
  const usedCardsData = usedCards?.pages?.map((page) => page.items).flat();

  // const getStatusBadge = (status: string, remainingSessions: number) => {
  //   switch (status) {
  //     case "active":
  //       return (
  //         <Badge className="bg-green-100 text-green-800 hover:bg-green-100">
  //           Đang sử dụng
  //         </Badge>
  //       );
  //     case "nearly_expired":
  //       return (
  //         <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">
  //           Sắp hết hạn
  //         </Badge>
  //       );
  //     case "expired":
  //       return (
  //         <Badge className="bg-red-100 text-red-800 hover:bg-red-100">
  //           Hết hạn
  //         </Badge>
  //       );
  //     default:
  //       return null;
  //   }
  // };

  const getProgressColor = (used: number, total: number) => {
    const percentage = (used / total) * 100;
    if (percentage >= 80) return "bg-red-500";
    if (percentage >= 60) return "bg-yellow-500";
    return "bg-green-500";
  };

  const getUsageProgress = (card: NonNullable<typeof usedCardsData>[number]) => {
    const comboItems = card.combo_items || card.services || [];
    if (card.type === CardType.ByUsageCount) {
      const totalUses = getVoucherInitialUses(card);
      const usedUses = getVoucherUsedUses(card);
      const remainingUses = getVoucherRemainingUses(card);

      return {
        summary: `${usedUses}/${totalUses} lần`,
        subtext: `Còn lại: ${remainingUses} lần`,
        progress: totalUses > 0 ? (usedUses / totalUses) * 100 : 0,
        color: getProgressColor(usedUses, totalUses || 1),
        trailingValue: formatCurrencyVND(card.price ?? 0),
      };
    }

    if (card.type === CardType.ByAmount) {
      const originalValue = card.price || 0;
      const remainingValue = card.remaining_balance || 0;
      const usedValue = Math.max(0, originalValue - remainingValue);

      return {
        summary: `${formatCurrencyVND(usedValue)} / ${formatCurrencyVND(originalValue)}`,
        subtext: `Còn lại: ${formatCurrencyVND(remainingValue)}`,
        progress:
          originalValue > 0 ? (usedValue / originalValue) * 100 : 0,
        color: getProgressColor(usedValue, originalValue || 1),
        trailingValue: formatCurrencyVND(remainingValue),
      };
    }

    const totalServices = comboItems.length;
    const remainingServices =
      comboItems.filter(
        (service) => (service.remaining_quantity ?? service.quantity ?? 0) > 0,
      ).length;
    const totalQuantity =
      comboItems.reduce(
        (sum, service) => sum + (service.initial_quantity ?? service.quantity ?? 0),
        0,
      );
    const remainingQuantity =
      comboItems.reduce(
        (sum, service) => sum + (service.remaining_quantity ?? service.quantity ?? 0),
        0,
      );

    return {
      summary:
        totalServices > 0
          ? `${remainingServices}/${totalServices} hạng mục`
          : (card.type_name || "Thẻ combo"),
      subtext:
        totalServices > 0
          ? `Còn lại: ${remainingQuantity}/${totalQuantity} đơn vị`
          : (card.code || ""),
      progress:
        totalQuantity > 0
          ? ((totalQuantity - remainingQuantity) / totalQuantity) * 100
          : 0,
      color: "bg-green-500",
      trailingValue:
        totalQuantity > 0
          ? `${remainingQuantity}/${totalQuantity}`
          : formatCurrencyVND(card.price ?? 0),
    };
  };

  return (
    <div className="space-y-4">
      {/* Search and Filter */}
      <div className="flex space-x-3">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            placeholder="Tìm theo tên khách hàng, tên thẻ hoặc mã thẻ..."
            value={searchParams.text_search}
            onChange={(e) =>
              setSearchParams({ ...searchParams, text_search: e.target.value })
            }
            className="pl-10"
          />
        </div>
        {/* <div className="flex space-x-2">
          <Button
            variant={filterStatus === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilterStatus("all")}
            className="text-xs"
          >
            Tất cả
          </Button>
          <Button
            variant={filterStatus === "active" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilterStatus("active")}
            className="text-xs"
          >
            Đang dùng
          </Button>
          <Button
            variant={filterStatus === "nearly_expired" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilterStatus("nearly_expired")}
            className="text-xs"
          >
            Sắp hết hạn
          </Button>
          <Button
            variant={filterStatus === "expired" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilterStatus("expired")}
            className="text-xs"
          >
            Hết hạn
          </Button>
        </div> */}
      </div>

      {/* Customer Card Usage List */}
      <div className="space-y-3 max-h-full overflow-y-auto">
        {usedCardsData?.map((card) => {
          const usageProgress = getUsageProgress(card);

          return (
            <div
              key={card.id}
              className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-all duration-200 cursor-pointer"
            >
              <div className="flex items-start justify-between mb-3">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
                  <User className="w-5 h-5 text-white" />
                </div>
                <div>
                  <div className="font-medium text-gray-900">
                    {card?.customer_name}
                  </div>
                  <div className="text-sm text-gray-600 flex items-center space-x-2">
                    <CreditCard className="w-3 h-3" />
                    <span>{card.code}</span>
                  </div>
                </div>
              </div>
              {/* {getStatusBadge(card.status, card.remaining_sessions)} */}
            </div>

            <div className="bg-gray-50 rounded-lg p-3 mb-3">
              <div className="font-medium text-sm text-gray-900 mb-2">
                {card.voucher_name}
              </div>
              <div className="grid grid-cols-2 gap-4 text-xs text-gray-600">
                <div className="flex items-center space-x-1">
                  <Calendar className="w-3 h-3" />
                  <span>Mua: {getDateTime(card.issued_at)}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <Calendar className="w-3 h-3" />
                  <span>HSD: {getDateTime(card.expire_at)}</span>
                </div>
              </div>
            </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Tiến độ sử dụng</span>
                  <span className="font-medium">{usageProgress.summary}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full transition-all duration-300 ${usageProgress.color}`}
                    style={{
                      width: `${Math.min(usageProgress.progress, 100)}%`,
                    }}
                  ></div>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">{usageProgress.subtext}</span>
                  <span className="font-medium text-blue-600">
                    {usageProgress.trailingValue}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {usedCardsData?.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          <CreditCard className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          <p>Không tìm thấy thông tin sử dụng thẻ nào</p>
        </div>
      )}
    </div>
  );
}
