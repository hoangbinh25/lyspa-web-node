"use client";

import { useDeferredValue, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  AlertCircle,
  Calendar,
  CreditCard,
  MapPin,
  Search,
  UserRound,
  X,
} from "lucide-react";
import type { IUsedVoucher } from "@/lib/api/voucher";
import { useCustomer } from "@/queries/useCustomers";
import { useCustomerVoucherUsageHistory } from "@/queries/order";
import {
  useGetCustomerVoucherById,
  useGetVoucherById,
} from "@/queries/voucher";
import { OwnershipStatus } from "@/lib/types/enum";
import {
  CardType,
  getVoucherInitialBalance,
  getVoucherInitialUses,
  getVoucherRemainingBalance,
  getVoucherUsedBalance,
  getVoucherRemainingUses,
  getVoucherUsedUses,
} from "@/lib/types/voucher";
import { formatCurrencyVND } from "@/lib/utils/currency";

interface UsedCardDetailModalProps {
  onClose: () => void;
  customerId: number;
  voucherId: number;
  usedVoucher?: IUsedVoucher | null;
}

const formatDate = (value?: string | null) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("vi-VN").format(date);
};

const formatDateTime = (value?: string | null) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

const getCardTypeLabel = (type: CardType) => {
  switch (type) {
    case CardType.ByAmount:
      return "Thẻ tiền";
    case CardType.Combo:
      return "Thẻ combo";
    default:
      return "Thẻ số lần";
  }
};

const getStatusBadgeClassName = (statusLabel: string) => {
  const normalized = statusLabel.trim().toLocaleLowerCase("vi-VN");

  if (normalized.includes("khóa")) {
    return "border-cyan-200 bg-cyan-100 text-cyan-700";
  }

  if (normalized.includes("thu hồi")) {
    return "border-rose-200 bg-rose-100 text-rose-700";
  }

  if (normalized.includes("hết hạn")) {
    return "border-amber-200 bg-amber-100 text-amber-700";
  }

  if (normalized.includes("hoàn thành")) {
    return "border-emerald-200 bg-emerald-100 text-emerald-700";
  }

  return "border-slate-200 bg-slate-100 text-slate-700";
};

const getHistoryMetricLabel = (cardType: CardType) => {
  switch (cardType) {
    case CardType.ByAmount:
      return "Số tiền đã dùng";
    case CardType.Combo:
      return "Số lượng đã dùng";
    default:
      return "Số lần đã sử dụng";
  }
};

const getHistoryUsageColumnLabel = (cardType: CardType) => {
  switch (cardType) {
    case CardType.ByAmount:
      return "Số tiền đã sử dụng";
    case CardType.Combo:
      return "Số lượng đã sử dụng";
    default:
      return "Số lần đã sử dụng";
  }
};

const getHistoryRowUsageValue = (
  historyItem: {
    used_amount?: number | null;
    used_uses?: number | null;
    usage_items?: Array<{ qty: number }>;
  },
  cardType: CardType,
) => {
  if (cardType === CardType.ByAmount) {
    return formatCurrencyVND(historyItem.used_amount || 0);
  }

  const usedQuantity =
    typeof historyItem.used_uses === "number"
      ? historyItem.used_uses
      : (historyItem.usage_items || []).reduce(
          (sum, usageItem) => sum + Number(usageItem.qty || 0),
          0,
        );

  return `${usedQuantity}`;
};

const getHistoryRowStaffLabel = (
  historyItem: {
    usage_items?: Array<{ service_employee_names?: string[] }>;
  },
) => {
  const staffNames = Array.from(
    new Set(
      (historyItem.usage_items || []).flatMap(
        (usageItem) => usageItem.service_employee_names || [],
      ),
    ),
  );

  return staffNames.length > 0 ? staffNames.join(", ") : "-";
};

const getHistoryRowNoteLabel = (
  historyItem: {
    usage_items?: Array<{ service_name: string; qty: number }>;
  },
  cardType: CardType,
) => {
  if (cardType === CardType.ByAmount) {
    return "Thanh toán bằng thẻ tiền";
  }

  const usageSummary = (historyItem.usage_items || [])
    .filter((usageItem) => Number(usageItem.qty || 0) > 0)
    .map((usageItem) => `${usageItem.service_name} x${usageItem.qty}`);

  return usageSummary.length > 0 ? usageSummary.join(", ") : "-";
};

const getTrackedUsageValue = (
  historyItems: Array<{
    used_amount?: number | null;
    used_uses?: number | null;
    usage_items?: Array<{ qty: number }>;
  }>,
  cardType: CardType,
) => {
  if (cardType === CardType.ByAmount) {
    return historyItems.reduce(
      (sum, historyItem) => sum + Number(historyItem.used_amount || 0),
      0,
    );
  }

  return historyItems.reduce((sum, historyItem) => {
    if (typeof historyItem.used_uses === "number") {
      return sum + historyItem.used_uses;
    }

    return (
      sum +
      (historyItem.usage_items || []).reduce(
        (innerSum, usageItem) => innerSum + Number(usageItem.qty || 0),
        0,
      )
    );
  }, 0);
};

const formatUsageGapLabel = (value: number, cardType: CardType) => {
  if (cardType === CardType.ByAmount) {
    return formatCurrencyVND(value);
  }

  return `${value}`;
};

export function UsedCardDetailModal({
  onClose,
  customerId,
  voucherId,
  usedVoucher,
}: UsedCardDetailModalProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const deferredSearchQuery = useDeferredValue(searchQuery);

  const resolvedCustomerId = Number(customerId || usedVoucher?.customer_id || 0);
  const resolvedCustomerVoucherId = Number(usedVoucher?.id || 0);

  const { data: customer } = useCustomer(resolvedCustomerId);
  const { data: cardDetails } = useGetVoucherById(voucherId);
  const { data: customerVoucherDetail } = useGetCustomerVoucherById(
    resolvedCustomerVoucherId,
    {
      enabled: resolvedCustomerVoucherId > 0,
    },
  );
  const { data: usageHistory, isLoading: isUsageHistoryLoading } =
    useCustomerVoucherUsageHistory(
      {
        customer_id: resolvedCustomerId,
        customer_voucher_id: resolvedCustomerVoucherId,
        page_size: 500,
      },
      {
        enabled: resolvedCustomerId > 0 && resolvedCustomerVoucherId > 0,
      },
    );

  const currentVoucher = customerVoucherDetail ?? usedVoucher;
  const cardType =
    currentVoucher?.type ?? cardDetails?.type ?? CardType.ByUsageCount;
  const comboServices = currentVoucher?.combo_items || currentVoucher?.services || [];
  const comboStats = comboServices.reduce(
    (acc, service) => {
      acc.totalServices += 1;
      acc.totalQuantity += service.initial_quantity ?? service.quantity ?? 0;
      acc.remainingQuantity += service.remaining_quantity ?? service.quantity ?? 0;
      return acc;
    },
    {
      totalServices: 0,
      totalQuantity: 0,
      remainingQuantity: 0,
    },
  );
  const usedComboQuantity = Math.max(
    0,
    comboStats.totalQuantity - comboStats.remainingQuantity,
  );
  const initialUses = getVoucherInitialUses(currentVoucher || usedVoucher || {});
  const remainingUses = getVoucherRemainingUses(currentVoucher || usedVoucher || {});
  const usedUses = getVoucherUsedUses(currentVoucher || usedVoucher || {});
  const isTrialAssigned =
    currentVoucher?.ownership_status === OwnershipStatus.TrialAssigned;
  const expireAt = currentVoucher?.expire_at;
  const isExpired =
    Boolean(expireAt) && new Date(expireAt || "").getTime() < Date.now();
  const statusLabel = isExpired
    ? "Hết hạn"
    : currentVoucher?.status_name || "Đang sử dụng";
  const statusBadgeClassName = getStatusBadgeClassName(statusLabel);
  const historyItems = usageHistory?.items || [];
  const trackedUsageValue = getTrackedUsageValue(historyItems, cardType);
  const balanceSource = {
    initial_balance:
      currentVoucher?.initial_balance ?? usedVoucher?.initial_balance,
    initial_used_amount:
      currentVoucher?.initial_used_amount ?? usedVoucher?.initial_used_amount,
    remaining_balance:
      currentVoucher?.remaining_balance ?? usedVoucher?.remaining_balance,
    amount: currentVoucher?.amount ?? usedVoucher?.amount ?? cardDetails?.amount,
    price:
      currentVoucher?.price ?? usedVoucher?.price ?? cardDetails?.price,
    sale_price:
      currentVoucher?.sale_price ?? usedVoucher?.sale_price ?? cardDetails?.price,
  };
  const derivedInitialBalance = getVoucherInitialBalance(balanceSource);
  const remainingBalance = getVoucherRemainingBalance(balanceSource);
  const derivedUsedBalance = getVoucherUsedBalance(balanceSource);
  const usedBalance =
    cardType === CardType.ByAmount
      ? Math.max(derivedUsedBalance, trackedUsageValue)
      : derivedUsedBalance;
  const initialBalance =
    cardType === CardType.ByAmount
      ? Math.max(derivedInitialBalance, remainingBalance + usedBalance)
      : derivedInitialBalance;
  const derivedUsageValue =
    cardType === CardType.ByAmount
      ? usedBalance
      : cardType === CardType.Combo
        ? usedComboQuantity
        : usedUses;
  const hasUsageHistoryGap = derivedUsageValue > trackedUsageValue;
  const usageGapValue = Math.max(0, derivedUsageValue - trackedUsageValue);
  const normalizedSearchQuery = deferredSearchQuery.trim().toLocaleLowerCase("vi-VN");
  const filteredHistoryItems = historyItems.filter((historyItem) => {
    if (!normalizedSearchQuery) return true;

    const searchableValues = [
      historyItem.order_code,
      formatDateTime(historyItem.used_date),
      getHistoryRowStaffLabel(historyItem),
      getHistoryRowNoteLabel(historyItem, cardType),
      getHistoryRowUsageValue(historyItem, cardType),
    ];

    return searchableValues.some((value) =>
      value.toLocaleLowerCase("vi-VN").includes(normalizedSearchQuery),
    );
  });

  const cardName =
    currentVoucher?.voucher_name ?? usedVoucher?.voucher_name ?? cardDetails?.name ?? "-";
  const customerName =
    customer?.full_name ?? currentVoucher?.customer_name ?? usedVoucher?.customer_name ?? "-";
  const phoneNumber =
    customer?.phone_number ?? currentVoucher?.phone_number ?? usedVoucher?.phone_number ?? "-";
  const cardCode = currentVoucher?.code || usedVoucher?.code || cardDetails?.code || "-";
  const noteText =
    currentVoucher?.card_function_description ||
    currentVoucher?.description ||
    usedVoucher?.card_function_description ||
    usedVoucher?.description ||
    "-";
  const branchName = currentVoucher?.branch_name || usedVoucher?.branch_name || "-";
  const historySummaryLabel = getHistoryMetricLabel(cardType);
  const historySummaryValue =
    cardType === CardType.ByAmount
      ? formatCurrencyVND(usedBalance)
      : `${cardType === CardType.Combo ? usedComboQuantity : usedUses}`;
  const historySummarySecondary =
    cardType === CardType.ByAmount
      ? `Còn lại ${formatCurrencyVND(remainingBalance)}`
      : `/${cardType === CardType.Combo ? comboStats.totalQuantity : initialUses}`;
  const remainingValueLabel =
    cardType === CardType.ByAmount
      ? formatCurrencyVND(remainingBalance)
      : `${cardType === CardType.Combo ? comboStats.remainingQuantity : remainingUses}`;
  const initialValueLabel =
    cardType === CardType.ByAmount
      ? formatCurrencyVND(initialBalance)
      : `${cardType === CardType.Combo ? comboStats.totalQuantity : initialUses}`;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        centerWhenFits
        className="z-[60] max-h-[92vh] w-[calc(100vw-2rem)] max-w-[980px] overflow-hidden p-0 sm:max-w-[980px]"
      >
        <DialogTitle className="sr-only">
          Lịch sử sử dụng thẻ {cardName}
        </DialogTitle>
        <DialogDescription className="sr-only">
          Thông tin và lịch sử sử dụng thẻ của khách hàng {customerName}.
        </DialogDescription>

        <div className="max-h-[92vh] overflow-y-auto rounded-lg bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div className="space-y-1">
              <h2 className="text-[20px] font-semibold leading-none text-slate-700 sm:text-[22px]">
                Lịch sử sử dụng thẻ
              </h2>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="h-8 w-8 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>

          <div className="space-y-3 p-3.5">
            <section className="rounded-md border border-slate-200 bg-white shadow-sm">
              <div className="space-y-3 border-b border-slate-200 px-4 py-3">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex min-w-0 items-center gap-2 text-base font-semibold text-sky-700 sm:text-lg">
                        <CreditCard className="h-4 w-4 sm:h-5 sm:w-5" />
                        <span className="truncate">{cardName}</span>
                      </div>
                      <span className="inline-flex rounded-md bg-lime-500 px-2 py-0.5 text-[11px] font-semibold text-white">
                        {isTrialAssigned ? "Thẻ thử" : getCardTypeLabel(cardType)}
                      </span>
                      <span
                        className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold ${statusBadgeClassName}`}
                      >
                        {statusLabel}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <UserRound className="h-3.5 w-3.5 text-slate-400" />
                        <span className="font-semibold text-slate-800">{customerName}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <CreditCard className="h-3.5 w-3.5 text-slate-400" />
                        <span>{phoneNumber}</span>
                      </span>
                      <span>Mã thẻ: <span className="font-semibold text-slate-800">{cardCode}</span></span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        <span>{branchName}</span>
                      </span>
                    </div>
                  </div>

                  <div className="grid min-w-full gap-2 sm:grid-cols-2 xl:min-w-[360px]">
                    <div className="rounded-md border border-sky-200 bg-sky-50 px-3 py-2">
                      <div className="text-[11px] font-semibold uppercase tracking-[0.04em] text-sky-700">
                        {historySummaryLabel}
                      </div>
                      <div className="mt-1 text-[24px] font-semibold leading-none text-sky-800">
                        {historySummaryValue}
                        {cardType !== CardType.ByAmount && (
                          <span className="ml-1 text-sm font-medium text-sky-500">
                            {historySummarySecondary}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
                        <div className="text-[10px] uppercase tracking-[0.04em] text-slate-500">
                          Ban đầu
                        </div>
                        <div className="mt-1 text-sm font-semibold text-slate-800">
                          {initialValueLabel}
                        </div>
                      </div>
                      <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
                        <div className="text-[10px] uppercase tracking-[0.04em] text-slate-500">
                          Còn lại
                        </div>
                        <div className="mt-1 text-sm font-semibold text-slate-800">
                          {remainingValueLabel}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-slate-500">
                  <span>Ngày cấp: <span className="font-medium text-slate-700">{formatDate(currentVoucher?.issued_at)}</span></span>
                  <span>HSD: <span className="font-medium text-slate-700">{currentVoucher?.expire_at ? formatDate(currentVoucher.expire_at) : "Vô thời hạn"}</span></span>
                  {noteText !== "-" && (
                    <span className="min-w-0 truncate">
                      Ghi chú: <span className="font-medium text-slate-700">{noteText}</span>
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-3 border-b border-slate-200 px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="relative min-w-0 max-w-[420px] flex-1">
                  <Search className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="voucher-history-search"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Tìm mã hóa đơn, nhân viên, nội dung..."
                    className="h-10 rounded-md border-slate-200 pr-10 text-sm"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="rounded-md bg-slate-100 px-2.5 py-1">
                    {filteredHistoryItems.length}/{historyItems.length} dòng
                  </span>
                  <span className="rounded-md bg-slate-100 px-2.5 py-1">
                    Tổng ghi nhận: {usageHistory?.total_count || historyItems.length}
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto px-4 py-3">
                {hasUsageHistoryGap && (
                  <div className="mb-3 flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-5 text-amber-800 sm:text-xs">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <div>
                      Đã ghi nhận chi tiết{" "}
                      <span className="font-semibold">
                        {formatUsageGapLabel(trackedUsageValue, cardType)}
                      </span>
                      {" "}trong tổng{" "}
                      <span className="font-semibold">
                        {formatUsageGapLabel(derivedUsageValue, cardType)}
                      </span>
                      {" "}đã sử dụng.
                      {usageGapValue > 0 && (
                        <>
                          {" "}Còn{" "}
                          <span className="font-semibold">
                            {formatUsageGapLabel(usageGapValue, cardType)}
                          </span>
                          {" "}chưa có lịch sử chi tiết từ hệ thống.
                        </>
                      )}
                    </div>
                  </div>
                )}

                <table className="min-w-full border border-slate-200 text-left text-[13px]">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="border-b border-slate-200 px-3 py-2.5 font-semibold">
                        Mã hóa đơn
                      </th>
                      <th className="border-b border-slate-200 px-3 py-2.5 font-semibold">
                        Thời gian
                      </th>
                      <th className="border-b border-slate-200 px-3 py-2.5 font-semibold">
                        {getHistoryUsageColumnLabel(cardType)}
                      </th>
                      <th className="border-b border-slate-200 px-3 py-2.5 font-semibold">
                        Nhân viên phục vụ
                      </th>
                      <th className="border-b border-slate-200 px-3 py-2.5 font-semibold">
                        Ghi chú
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white text-slate-700">
                    {isUsageHistoryLoading ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-4 py-8 text-center text-sm text-slate-500"
                        >
                          Đang tải lịch sử sử dụng thẻ...
                        </td>
                      </tr>
                    ) : filteredHistoryItems.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-4 py-8 text-center text-sm text-slate-500"
                        >
                          {normalizedSearchQuery
                            ? "Không tìm thấy kết quả phù hợp."
                            : hasUsageHistoryGap
                              ? `Chưa có lịch sử chi tiết cho ${formatUsageGapLabel(
                                  derivedUsageValue,
                                  cardType,
                                )} đã sử dụng.`
                              : "Chưa có lịch sử sử dụng thẻ."}
                        </td>
                      </tr>
                    ) : (
                      filteredHistoryItems.map((historyItem) => (
                        <tr
                          key={`${historyItem.order_detail_id}-${historyItem.customer_voucher_id}-${historyItem.used_date}`}
                          className="align-top hover:bg-slate-50"
                        >
                          <td className="border-b border-slate-200 px-3 py-2.5 font-semibold text-sky-600">
                            {historyItem.order_code || `#${historyItem.order_id}`}
                          </td>
                          <td className="border-b border-slate-200 px-3 py-2.5 whitespace-nowrap">
                            {formatDateTime(historyItem.used_date)}
                          </td>
                          <td className="border-b border-slate-200 px-3 py-2.5 whitespace-nowrap">
                            {getHistoryRowUsageValue(historyItem, cardType)}
                          </td>
                          <td className="border-b border-slate-200 px-3 py-2.5 leading-5">
                            {getHistoryRowStaffLabel(historyItem)}
                          </td>
                          <td className="border-b border-slate-200 px-3 py-2.5 leading-5">
                            {getHistoryRowNoteLabel(historyItem, cardType)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>

              </div>
            </section>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
