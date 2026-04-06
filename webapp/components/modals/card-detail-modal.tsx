"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { formatCurrencyVND } from "@/lib/utils/currency";
import { validateColor } from "@/lib/utils/color";
import type { IVoucherItem } from "@/lib/api/voucher";
import {
  CardType,
  formatVoucherDuration,
  getComboItemKey,
  getComboItemName,
  getComboItemTypeLabel,
  getVoucherInitialUses,
  getVoucherUsedUses,
  type IServiceCombo,
} from "@/lib/types/voucher";
import { useGetUsedVouchers, useGetVoucherById } from "@/queries/voucher";
import { useMemo, useState } from "react";
import {
  Users,
  Calendar,
  CreditCard,
  Package,
  Clock,
  FileText,
  Search,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface CardDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  card: IVoucherItem;
}

const getAvatarInitial = (name: string) => {
  const trimmedName = name.trim();
  if (!trimmedName) return "?";
  const [firstChar] = Array.from(trimmedName);
  return firstChar?.toLocaleUpperCase("vi-VN") || "?";
};

const normalizeComboItems = (
  ...sources: Array<IServiceCombo[] | null | undefined>
) => {
  const mergedItems = sources.flatMap((source) => source || []);
  const seen = new Set<string>();

  return mergedItems.filter((item) => {
    const signature = [
      getComboItemKey(item),
      item.quantity ?? "",
      item.initial_quantity ?? "",
      item.remaining_quantity ?? "",
      item.unit_price ?? "",
      item.note ?? "",
      item.item_name ?? item.service_name ?? "",
    ].join(":");

    if (seen.has(signature)) {
      return false;
    }

    seen.add(signature);
    return true;
  });
};

export function CardDetailModal({
  isOpen,
  onClose,
  card,
}: CardDetailModalProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const { data: cardDetail, isLoading: isCardDetailLoading } = useGetVoucherById(
    card.id,
    { enabled: isOpen && !!card.id },
  );
  const { data: usedVouchers } = useGetUsedVouchers({
    voucher_id: card.id,
    page_size: 50,
  }, { enabled: isOpen && !!card.id });

  const detail = cardDetail || card;
  const customers = usedVouchers?.pages.flatMap((page) => page.items) || [];
  const comboItems = useMemo(
    () => normalizeComboItems(detail.combo_items, detail.services),
    [detail.combo_items, detail.services],
  );

  const getCardTypeName = (type: number) => {
    switch (type) {
      case CardType.ByUsageCount:
        return "Thẻ số lần";
      case CardType.ByAmount:
        return "Thẻ tiền";
      case CardType.Combo:
        return "Thẻ combo";
      default:
        return "Không xác định";
    }
  };

  const getStatusBadge = (status: number) => {
    switch (status) {
      case 0:
        return (
          <span className="px-2 py-0.5 text-[10px] font-medium rounded-full bg-green-100 text-green-700 border border-green-200">
            Đang dùng
          </span>
        );
      case 1:
        return (
          <span className="px-2 py-0.5 text-[10px] font-medium rounded-full bg-gray-100 text-gray-700 border border-gray-200">
            Hết
          </span>
        );
      case 2:
        return (
          <span className="px-2 py-0.5 text-[10px] font-medium rounded-full bg-red-100 text-red-700 border border-red-200">
            Thu hồi
          </span>
        );
      case 3:
        return (
          <span className="px-2 py-0.5 text-[10px] font-medium rounded-full bg-orange-100 text-orange-700 border border-orange-200">
            Khóa
          </span>
        );
      case 4:
        return (
          <span className="px-2 py-0.5 text-[10px] font-medium rounded-full bg-yellow-100 text-yellow-700 border border-yellow-200">
            Hết hạn
          </span>
        );
      default:
        return null;
    }
  };

  const getComboSummary = (
    services:
      | Array<{
        quantity?: number | null;
        initial_quantity?: number | null;
        remaining_quantity?: number | null;
      }>
      | null
      | undefined,
  ) => {
    const normalizedServices = services || [];
    const totalServices = normalizedServices.length;
    const remainingServices = normalizedServices.filter(
      (service) => (service.remaining_quantity ?? service.quantity ?? 0) > 0,
    ).length;
    const totalQuantity = normalizedServices.reduce(
      (sum, service) => sum + (service.initial_quantity ?? service.quantity ?? 0),
      0,
    );
    const remainingQuantity = normalizedServices.reduce(
      (sum, service) => sum + (service.remaining_quantity ?? service.quantity ?? 0),
      0,
    );

    return { totalServices, remainingServices, totalQuantity, remainingQuantity };
  };
  const comboSummary = getComboSummary(comboItems);
  const comboValue = comboItems.reduce(
    (sum, item) => sum + (Number(item.quantity || 0) * Number(item.unit_price || 0)),
    0,
  );

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-none min-w-[60vw] max-h-[85vh] p-0 gap-0 overflow-hidden">
        {/* Header */}
        <DialogHeader className="p-4 pb-3 border-b bg-gradient-to-r from-slate-50 to-gray-50">
          <DialogTitle className="flex items-center gap-3 text-base">
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: validateColor(detail.color_hex) }}
            >
              <CreditCard className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-semibold text-gray-900">{detail.name}</div>
              <div className="text-xs font-normal text-gray-500 mt-0.5">
                Mã: {detail.code}
              </div>
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-0 overflow-hidden max-h-[calc(85vh-140px)]">
          {/* Left Column: Card Information */}
          <div className="flex flex-col border-r bg-white overflow-y-auto">
            <div className="p-4">
              <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                <FileText className="w-4 h-4" />
                Thông tin thẻ
              </h3>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="bg-slate-50 rounded-lg p-2.5">
                  <div className="flex items-center gap-2 text-xs text-gray-600 mb-1">
                    <Package className="w-3.5 h-3.5" />
                    <span>Loại thẻ</span>
                  </div>
                  <div className="text-sm font-semibold text-gray-900">
                    {getCardTypeName(detail.type)}
                  </div>
                </div>

                <div className="bg-slate-50 rounded-lg p-2.5">
                  <div className="flex items-center gap-2 text-xs text-gray-600 mb-1">
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>Giá bán</span>
                  </div>
                  <div className="text-sm font-semibold text-blue-600">
                    {formatCurrencyVND(detail.price)}
                  </div>
                </div>

                <div className="bg-slate-50 rounded-lg p-2.5">
                  <div className="flex items-center gap-2 text-xs text-gray-600 mb-1">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Thời hạn</span>
                  </div>
                  <div className="text-sm font-semibold text-gray-900">
                    {formatVoucherDuration(detail.months, detail.days)}
                  </div>
                </div>

                <div className="bg-slate-50 rounded-lg p-2.5">
                  <div className="text-xs text-gray-600 mb-1">
                    {detail.type === CardType.Combo ? "Tổng quyền lợi" : "Tổng số lần SD"}
                  </div>
                  <div className="text-sm font-semibold text-gray-900">
                    {detail.type === CardType.Combo
                      ? `${comboSummary.totalServices} hạng mục`
                      : detail.unlimited_usage
                        ? "Không giới hạn"
                        : getVoucherInitialUses(detail)}
                  </div>
                </div>

                <div className="bg-slate-50 rounded-lg p-2.5">
                  <div className="text-xs text-gray-600 mb-1">
                    {detail.type === CardType.Combo ? "Tổng giá trị quyền lợi" : "Giá trị dịch vụ"}
                  </div>
                  <div className="text-sm font-semibold text-gray-900">
                    {formatCurrencyVND(
                      detail.type === CardType.Combo ? comboValue : detail.unit_service_value,
                    )}
                  </div>
                </div>

                {detail.type !== CardType.Combo && (
                  <div className="bg-slate-50 rounded-lg p-2.5">
                    <div className="text-xs text-gray-600 mb-1">
                      Thời gian mỗi lần
                    </div>
                    <div className="text-sm font-semibold text-gray-900">
                      {detail.service_duration_per_use} phút
                    </div>
                  </div>
                )}
              </div>

              {detail.description && (
                <div className="mt-3 p-2.5 bg-amber-50 rounded-lg border border-amber-100">
                  <div className="text-xs text-amber-800 font-medium mb-1">
                    Mô tả chức năng
                  </div>
                  <div className="text-xs text-amber-900">
                    {detail.description}
                  </div>
                </div>
              )}

              {detail.type === CardType.Combo && (
                <div className="mt-3 p-3 bg-white rounded-lg border border-gray-200">
                  <div className="text-xs font-semibold text-gray-700 mb-2">
                    Danh sách quyền lợi trong combo
                  </div>
                  {comboItems.length ? (
                    <div className="space-y-2">
                      {comboItems.map((service, index) => (
                        <div
                          key={`${service.item_type ?? 0}-${service.item_ref_id ?? service.id}-${index}`}
                          className="flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-medium text-gray-900 truncate">
                              {getComboItemName(service)}
                            </div>
                            <div className="text-[10px] text-blue-600 mt-0.5">
                              {getComboItemTypeLabel(service)}
                            </div>
                            {service.note && (
                              <div className="text-[10px] text-gray-500 truncate">
                                {service.note}
                              </div>
                            )}
                          </div>
                          <div className="text-right">
                            <div className="text-gray-600">
                              SL: {service.quantity}
                            </div>
                            <div className="text-blue-600 font-semibold">
                              {formatCurrencyVND(service.unit_price)}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : isCardDetailLoading ? (
                    <div className="text-xs text-gray-500">
                      Đang tải hạng mục trong combo...
                    </div>
                  ) : (
                    <div className="text-xs text-gray-500">
                      Chưa có hạng mục nào trong combo này
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Customer List */}
          <div className="flex flex-col overflow-hidden bg-gray-50">
            <div className="p-4 pb-3 border-b bg-white">
              <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                <Users className="w-4 h-4" />
                Khách hàng đã cấp ({customers.length})
              </h3>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Tìm khách hàng..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-9 text-sm"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3">
              {customers?.length === 0 ? (
                <div className="text-center py-12 text-gray-500 text-sm">
                  {searchQuery
                    ? "Không tìm thấy khách hàng"
                    : "Chưa có khách hàng nào được cấp thẻ này"}
                </div>
              ) : (
                <div className="grid gap-2">
                  {customers?.map((customer) => (
                    <div
                      key={customer.id}
                      className="bg-white rounded-lg p-2.5 border border-gray-200 hover:border-blue-300 hover:shadow-sm transition-all"
                    >
                      <div className="flex items-center gap-2.5">
                        <Avatar className="w-9 h-9">
                          <AvatarFallback
                            delayMs={0}
                            className="bg-blue-100 text-blue-700 text-xs font-semibold"
                          >
                            {getAvatarInitial(customer.customer_name)}
                          </AvatarFallback>
                        </Avatar>

                        <div className="flex-1 min-w-0">

                          <div className="flex items-center gap-2 mb-0.5">
                            <span className="font-medium text-sm text-gray-900 truncate">
                              {customer.customer_name}
                            </span>
                            {customer.type === CardType.ByUsageCount &&
                              getStatusBadge(customer.status)}
                          </div>
                          <div className="flex items-center gap-2.5 text-[10px] text-gray-500">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {new Date(customer.issued_at).toLocaleDateString(
                                "vi-VN",
                              )}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {customer.expire_at
                                ? new Date(customer.expire_at).toLocaleDateString("vi-VN")
                                : "Vô thời hạn"}
                            </span>
                          </div>
                        </div>

                        <div className="text-right">
                          {customer.type === CardType.ByUsageCount ? (
                            <div>
                              <div className="text-[10px] text-gray-500">
                                Đã dùng
                              </div>
                              <div className="text-sm font-semibold text-gray-900">
                                {getVoucherUsedUses(customer)}/{getVoucherInitialUses(customer)}
                              </div>
                            </div>
                          ) : customer.type === CardType.ByAmount ? (
                            <div>
                              <div className="text-[10px] text-gray-500">
                                Còn lại
                              </div>
                              <div className="text-xs font-semibold text-blue-600">
                                {formatCurrencyVND(
                                  customer.remaining_balance || 0,
                                )}
                              </div>
                            </div>
                          ) : (
                            <div>
                              <div className="text-[10px] text-gray-500">
                                Còn quyền lợi
                              </div>
                              <div className="text-xs font-semibold text-blue-600">
                                {(() => {
                                  const comboSummary = getComboSummary(
                                    normalizeComboItems(
                                      customer.combo_items,
                                      customer.services,
                                    ),
                                  );
                                  return comboSummary.totalServices > 0
                                    ? `${comboSummary.remainingServices}/${comboSummary.totalServices} hạng mục`
                                    : "-";
                                })()}
                              </div>
                              <div className="text-[10px] text-gray-500">
                                {(() => {
                                  const comboSummary = getComboSummary(
                                    normalizeComboItems(
                                      customer.combo_items,
                                      customer.services,
                                    ),
                                  );
                                  return comboSummary.totalQuantity > 0
                                    ? `${comboSummary.remainingQuantity}/${comboSummary.totalQuantity} đơn vị`
                                    : "";
                                })()}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      {customer.description && (
                        <div className="mt-2 pt-2 border-t border-gray-100">
                          <div className="text-[10px] text-gray-600">
                            {customer.description}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 border-t bg-white flex justify-end">
          <Button
            onClick={onClose}
            size="sm"
            className="bg-gray-500 hover:bg-gray-600 h-9"
          >
            Đóng
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
