import React from "react";

import DebtOrdersSheet from "@/components/customer/debt-orders-sheet";
import OrderDetailPanel from "@/components/orders/order-detail-panel";
import { HistorySectionCard } from "@/components/views/customer-history/section-card";
import {
  CardUsageHistoryList,
  type CardUsageHistoryEntry,
  ProductsList,
  ServicesList,
  VouchersList,
} from "@/components/views/customer-history/type-lists";
import { groupPurchasedItems } from "@/lib/api/customers";
import type { IUsedVoucher } from "@/lib/api/voucher";
import { OrderStatus, PaymentMethod } from "@/lib/types/enum";
import {
  CardType,
  getComboSummary,
  getVoucherInitialBalance,
  getVoucherInitialUses,
  getVoucherRemainingBalance,
  getVoucherRemainingUses,
  getVoucherUsedUses,
  isVoucherUnavailable,
} from "@/lib/types/voucher";
import { formatCurrencyVND } from "@/lib/utils/currency";
import {
  useCustomerVoucherUsageHistory,
  useOrderCompleted,
  usePaymentHistory,
} from "@/queries/order";
import {
  usePurchasedProducts,
  usePurchasedServices,
} from "@/queries/useCustomers";
import { useGetCustomerVouchers } from "@/queries/voucher";
import type { IOrderListItem } from "@/lib/api/order";
const formatEmployeeList = (names?: string[] | null) => {
  const list = (names || []).map((name) => name.trim()).filter(Boolean);
  if (!list.length) return null;
  if (list.length === 1) return list[0];
  if (list.length === 2) return `${list[0]} và ${list[1]}`;
  return `${list.slice(0, -1).join(", ")} và ${list[list.length - 1]}`;
};

const getUniqueEmployeeNames = (
  usageItems?:
    | Array<{
      service_employee_names?: string[] | null;
    }>
    | null,
) => {
  return Array.from(
    new Set(
      (usageItems || [])
        .flatMap((item) => item.service_employee_names || [])
        .map((name) => name.trim())
        .filter(Boolean),
    ),
  );
};

const getCardUsageServiceSummary = (
  usageItems?:
    | Array<{
      service_id?: number | null;
      service_name?: string | null;
      qty?: number | null;
    }>
    | null,
) => {
  const items = (usageItems || [])
    .filter((item) => (item.qty || 0) > 0)
    .map((item) => {
      const serviceName =
        item.service_name ||
        (item.service_id ? `Dịch vụ #${item.service_id}` : "Dịch vụ");
      const qty = item.qty || 1;
      return qty > 1 ? `${serviceName} x${qty}` : serviceName;
    });

  return items.length ? items.join(", ") : null;
};

const getCardUsageUsedLabel = (
  type: CardType,
  usedAmount?: number | null,
  usedUses?: number | null,
) => {
  return type === CardType.ByAmount
    ? formatCurrencyVND(usedAmount || 0)
    : `${usedUses || 0} lượt`;
};

const getCardUsageRemainingText = (
  type: CardType,
  entry: {
    remaining_balance?: number | null;
    initial_balance?: number | null;
    remaining_uses?: number | null;
    initial_uses?: number | null;
    used_uses?: number | null;
    usage_items?: Array<{
      remaining_quantity?: number | null;
      initial_quantity?: number | null;
    }>;
  },
) => {
  if (type === CardType.ByAmount) {
    if (
      typeof entry.remaining_balance !== "number"
      && typeof entry.initial_balance !== "number"
    ) {
      return null;
    }

    return `${formatCurrencyVND(entry.remaining_balance || 0)} / ${formatCurrencyVND(entry.initial_balance || 0)}`;
  }

  if (type === CardType.Combo) {
    const usageItems = entry.usage_items || [];
    const hasQuantityInfo = usageItems.some(
      (item) =>
        typeof item.remaining_quantity === "number"
        || typeof item.initial_quantity === "number",
    );

    if (!hasQuantityInfo) return null;

    const remaining = usageItems.reduce(
      (sum, item) => sum + (item.remaining_quantity || 0),
      0,
    );
    const initial = usageItems.reduce(
      (sum, item) => sum + (item.initial_quantity || 0),
      0,
    );

    return `${remaining} / ${initial} lượt`;
  }

  if (
    typeof entry.remaining_uses !== "number"
    && typeof entry.initial_uses !== "number"
    && typeof entry.used_uses !== "number"
  ) {
    return null;
  }

  return `${getVoucherRemainingUses(entry)} / ${getVoucherInitialUses({
    ...entry,
    used_uses: getVoucherUsedUses(entry),
  })} lượt`;
};

const normalizeOrderCode = (value?: string | null) =>
  (value || "").replace(/^#/, "").trim().toUpperCase();

const getCurrentVoucherRemainingText = (voucher?: IUsedVoucher | null) => {
  if (!voucher) return null;

  if (voucher.type === CardType.ByAmount) {
    return `${formatCurrencyVND(getVoucherRemainingBalance(voucher))} / ${formatCurrencyVND(getVoucherInitialBalance(voucher))}`;
  }

  if (voucher.type === CardType.Combo) {
    const comboSummary = getComboSummary(voucher.combo_items, voucher.services);
    if (comboSummary.totalQuantity > 0) {
      return `${comboSummary.remainingQuantity} / ${comboSummary.totalQuantity} lượt`;
    }

    if (comboSummary.totalItems > 0) {
      return `${comboSummary.remainingItems} / ${comboSummary.totalItems} hạng mục`;
    }

    return null;
  }

  const initialUses = getVoucherInitialUses(voucher);
  const remainingUses = getVoucherRemainingUses(voucher);
  if (initialUses <= 0 && remainingUses <= 0) {
    return null;
  }

  return `${remainingUses} / ${initialUses} lượt`;
};

export const CustomerHistory = ({
  onOpenNotesModal,
  onSelectVoucher,
  customerId,
}: {
  onOpenNotesModal: () => void;
  onSelectVoucher?: (voucher: IUsedVoucher) => void;
  customerId: number;
}) => {
  const {
    data: orderCompleted,
    isLoading: isLoadingOverview,
    refetch: refetchOrderCompleted,
  } =
    useOrderCompleted({
      customer_id: customerId,
      page_index: 1,
      page_size: 50,
      statuses: [OrderStatus.Completed, OrderStatus.Pending],
    });
  const {
    data: paymentHistory,
    isLoading: paymentHistoryLoading,
    refetch: refetchPaymentHistory,
  } =
    usePaymentHistory({
      customer_id: customerId,
      page_index: 1,
      page_size: 50,
    });

  const {
    data: purchasedServices,
    isLoading: isLoadingServices,
    refetch: refetchPurchasedServices,
  } =
    usePurchasedServices(customerId, {
      page_index: 1,
      page_size: 50,
    });

  const {
    data: purchasedProducts,
    isLoading: isLoadingProducts,
    refetch: refetchPurchasedProducts,
  } =
    usePurchasedProducts(customerId, {
      page_index: 1,
      page_size: 50,
    });

  const {
    data: customerVouchers,
    isLoading: isLoadingVouchers,
    refetch: refetchCustomerVouchers,
  } =
    useGetCustomerVouchers(customerId, {
      page_index: 1,
      page_size: 50,
    });

  const orderCompleteds = orderCompleted?.items ?? [];
  const vouchers = customerVouchers?.items ?? [];
  const [ordersSheetOpen, setOrdersSheetOpen] = React.useState(false);
  const [paymentsSheetOpen, setPaymentsSheetOpen] = React.useState(false);
  const [vouchersSheetOpen, setVouchersSheetOpen] = React.useState(false);
  const [cardUsageSheetOpen, setCardUsageSheetOpen] = React.useState(false);
  const [servicesSheetOpen, setServicesSheetOpen] = React.useState(false);
  const [productsSheetOpen, setProductsSheetOpen] = React.useState(false);
  const [selectedHistoryOrder, setSelectedHistoryOrder] =
    React.useState<IOrderListItem | null>(null);

  const {
    data: customerVoucherUsageHistory,
    isLoading: isLoadingCustomerVoucherUsageHistory,
  } = useCustomerVoucherUsageHistory(
    {
      customer_id: customerId,
      page_index: 1,
      page_size: 50,
    },
    { enabled: cardUsageSheetOpen },
  );

  React.useEffect(() => {
    if (!customerId) return;

    void Promise.all([
      refetchOrderCompleted(),
      refetchPaymentHistory(),
      refetchPurchasedServices(),
      refetchPurchasedProducts(),
      refetchCustomerVouchers(),
    ]);
  }, [
    customerId,
    refetchCustomerVouchers,
    refetchOrderCompleted,
    refetchPaymentHistory,
    refetchPurchasedProducts,
    refetchPurchasedServices,
  ]);

  // Group the items for display
  const groupedServices = React.useMemo(() => {
    if (!purchasedServices?.items) return [];
    return groupPurchasedItems(purchasedServices.items);
  }, [purchasedServices]);

  const groupedProducts = React.useMemo(() => {
    if (!purchasedProducts?.items) return [];
    return groupPurchasedItems(purchasedProducts.items);
  }, [purchasedProducts]);

  const completedOrdersById = React.useMemo(() => {
    return new Map<number, IOrderListItem>(
      orderCompleteds.map((item) => [item.order_id || item.id, item]),
    );
  }, [orderCompleteds]);

  const completedOrdersByCode = React.useMemo(() => {
    return new Map<string, IOrderListItem>(
      orderCompleteds
        .map((item) => [normalizeOrderCode(item.code), item] as const)
        .filter(([code]) => Boolean(code)),
    );
  }, [orderCompleteds]);

  const paymentHistoryItems = React.useMemo(() => {
    const normalizedPayments = (paymentHistory?.items ?? []).map((item) => {
      const matchedOrder = completedOrdersByCode.get(
        normalizeOrderCode(item.order_code),
      );

      return {
        ...item,
        order_id: matchedOrder?.order_id ?? matchedOrder?.id ?? null,
      };
    });

    const representedOrderIds = new Set(
      normalizedPayments
        .map((item) => item.order_id)
        .filter(
          (orderId): orderId is number =>
            typeof orderId === "number" && Number.isFinite(orderId) && orderId > 0,
        ),
    );

    const purchaseFallbackRows = orderCompleteds
      .filter((order) => {
        const orderId = order.order_id || order.id;
        return (
          Boolean(orderId)
          && !representedOrderIds.has(orderId)
          && Number(order.paid_total || 0) > 0
          && order.status !== OrderStatus.Cancelled
        );
      })
      .map((order) => ({
        payment_id: -(order.order_id || order.id),
        order_id: order.order_id || order.id,
        order_code: order.code,
        payment_date: order.updated_date || order.created_date,
        amount: Number(order.paid_total || 0),
        method: PaymentMethod.Multiple,
        customer_voucher_id: null,
        is_money_voucher_payment: false,
        is_debt_repayment: false,
        method_text: "Lịch sử mua hàng",
        note_text: null,
        status_text: "Đã thanh toán",
      }));

    return [...normalizedPayments, ...purchaseFallbackRows].sort((left, right) => {
      const leftDate = left.payment_date ? new Date(left.payment_date).getTime() : 0;
      const rightDate = right.payment_date ? new Date(right.payment_date).getTime() : 0;
      return rightDate - leftDate;
    });
  }, [completedOrdersByCode, orderCompleteds, paymentHistory?.items]);

  const customerVouchersById = React.useMemo(() => {
    return new Map<number, IUsedVoucher>(vouchers.map((voucher) => [voucher.id, voucher]));
  }, [vouchers]);

  const voucherStats = React.useMemo(() => {
    return vouchers.reduce(
      (acc, voucher) => {
        const isUnavailable = isVoucherUnavailable(voucher);

        acc.totalCount += 1;

        if (!isUnavailable) {
          if (voucher.type === CardType.Combo) {
            acc.totalRemainingUses += getComboSummary(
              voucher.combo_items,
              voucher.services,
            ).remainingQuantity;
          } else if (voucher.type === CardType.ByAmount) {
            acc.totalRemainingBalance += getVoucherRemainingBalance(voucher);
          }

          if (voucher.type === CardType.ByUsageCount) {
            acc.totalRemainingUses += getVoucherRemainingUses(voucher);
          }
        }

        if (isUnavailable) {
          acc.unavailableCount += 1;
        }

        return acc;
      },
      {
        totalCount: 0,
        totalRemainingBalance: 0,
        totalRemainingUses: 0,
        unavailableCount: 0,
      },
    );
  }, [vouchers]);

  const serviceStats = React.useMemo(() => {
    return groupedServices.reduce(
      (acc, service) => {
        acc.totalItems += 1;
        acc.totalQty += service.totalQty || 0;
        acc.totalAmount += service.totalAmount || 0;
        return acc;
      },
      { totalItems: 0, totalQty: 0, totalAmount: 0 },
    );
  }, [groupedServices]);

  const productStats = React.useMemo(() => {
    return groupedProducts.reduce(
      (acc, product) => {
        acc.totalItems += 1;
        acc.totalQty += product.totalQty || 0;
        acc.totalAmount += product.totalAmount || 0;
        return acc;
      },
      { totalItems: 0, totalQty: 0, totalAmount: 0 },
    );
  }, [groupedProducts]);

  const cardUsageHistory = React.useMemo<CardUsageHistoryEntry[]>(() => {
    const groupedEntries = new Map<string, CardUsageHistoryEntry>();

    (customerVoucherUsageHistory?.items ?? []).forEach((entry) => {
      const groupKey = `${entry.customer_voucher_id}-${entry.type}-${entry.voucher_name}`;
      const remainingText = getCardUsageRemainingText(entry.type, entry);
      const sessionStaffNames = formatEmployeeList(
        getUniqueEmployeeNames(entry.usage_items),
      );
      const sessionServiceSummary = getCardUsageServiceSummary(entry.usage_items);

      if (!groupedEntries.has(groupKey)) {
        groupedEntries.set(groupKey, {
          key: groupKey,
          voucherName: entry.voucher_name,
          voucherType: entry.type,
          voucherTypeLabel: entry.type_text,
          customerVoucherId: entry.customer_voucher_id,
          remainingText,
          totalSessions: 0,
          totalUsedAmount: 0,
          totalUsedUses: 0,
          sessions: [],
        });
      }

      const currentGroup = groupedEntries.get(groupKey)!;
      currentGroup.totalSessions += 1;
      currentGroup.totalUsedAmount += entry.used_amount || 0;
      currentGroup.totalUsedUses += entry.used_uses || 0;
      if (!currentGroup.remainingText && remainingText) {
        currentGroup.remainingText = remainingText;
      }

      currentGroup.sessions.push({
        key: `${entry.order_detail_id}-${entry.customer_voucher_id}-${entry.type}-${entry.used_date}`,
        orderId: entry.order_id,
        orderDetailId: entry.order_detail_id,
        orderCode: entry.order_code || `#${entry.order_id}`,
        usedAt: entry.used_date,
        orderStatus: entry.order_status,
        voucherName: entry.voucher_name,
        voucherCode: entry.voucher_code || null,
        usedFieldLabel:
          entry.type === CardType.ByAmount
            ? "Giá trị sử dụng"
            : "Số lần sử dụng",
        staffNames: sessionStaffNames,
        usedLabel: getCardUsageUsedLabel(
          entry.type,
          entry.used_amount,
          entry.used_uses,
        ),
        serviceSummary: sessionServiceSummary,
        note: completedOrdersById.get(entry.order_id)?.note || null,
      });
    });

    return Array.from(groupedEntries.values())
      .map((group) => ({
        ...group,
        remainingText:
          getCurrentVoucherRemainingText(
            typeof group.customerVoucherId === "number"
              ? customerVouchersById.get(group.customerVoucherId)
              : null,
          ) || group.remainingText,
        sessions: [...group.sessions].sort((left, right) => {
          const leftDate = left.usedAt ? new Date(left.usedAt).getTime() : 0;
          const rightDate = right.usedAt ? new Date(right.usedAt).getTime() : 0;
          return rightDate - leftDate;
        }),
      }))
      .sort((left, right) => {
        const leftDate = left.sessions[0]?.usedAt
          ? new Date(left.sessions[0].usedAt).getTime()
          : 0;
        const rightDate = right.sessions[0]?.usedAt
          ? new Date(right.sessions[0].usedAt).getTime()
          : 0;
        return rightDate - leftDate;
      });
  }, [completedOrdersById, customerVoucherUsageHistory, customerVouchersById]);

  const cardUsageStats = React.useMemo(() => {
    const orderIds = new Set<number>();
    const voucherIds = new Set<number>();

    return cardUsageHistory.reduce(
      (acc, entry) => {
        if (typeof entry.customerVoucherId === "number") {
          voucherIds.add(entry.customerVoucherId);
        }

        entry.sessions.forEach((session) => {
          orderIds.add(session.orderId);
        });

        acc.totalOrders = orderIds.size;
        acc.totalVouchers = voucherIds.size;
        acc.totalMoneyUsed += entry.totalUsedAmount || 0;
        acc.totalUses += entry.totalUsedUses || 0;

        return acc;
      },
      {
        totalOrders: 0,
        totalVouchers: 0,
        totalMoneyUsed: 0,
        totalUses: 0,
      },
    );
  }, [cardUsageHistory]);

  const usedCustomerVoucherIds = React.useMemo(() => {
    return new Set(
      cardUsageHistory
        .map((entry) => entry.customerVoucherId)
        .filter(
          (customerVoucherId): customerVoucherId is number =>
            typeof customerVoucherId === "number",
        ),
    );
  }, [cardUsageHistory]);

  const vouchersWithoutUsageHistory = React.useMemo(() => {
    return vouchers.filter((voucher) => !usedCustomerVoucherIds.has(voucher.id));
  }, [usedCustomerVoucherIds, vouchers]);

  const usedVoucherCount = React.useMemo(() => {
    return vouchers.filter((voucher) => Boolean(voucher.last_used_at)).length;
  }, [vouchers]);

  const isCardUsageLoading =
    cardUsageSheetOpen && isLoadingCustomerVoucherUsageHistory;

  const handleOpenHistoryOrder = React.useCallback(
    (
      orderId?: number | null,
      orderCode?: string | null,
      orderDate?: string | null,
    ) => {
      const matchedOrder =
        (typeof orderId === "number" ? completedOrdersById.get(orderId) : null) ||
        completedOrdersByCode.get(normalizeOrderCode(orderCode));

      if (matchedOrder) {
        setSelectedHistoryOrder(matchedOrder);
        return;
      }

      if (typeof orderId !== "number" || !Number.isFinite(orderId) || orderId <= 0) {
        return;
      }

      setSelectedHistoryOrder({
        order_id: orderId,
        id: orderId,
        full_name: orderCompleteds[0]?.full_name ?? "",
        phone_number: orderCompleteds[0]?.phone_number ?? "",
        code: normalizeOrderCode(orderCode) || `#${orderId}`,
        branch_id: orderCompleteds[0]?.branch_id ?? 0,
        customer_id: customerId,
        status: OrderStatus.Completed,
        subtotal: 0,
        line_discount_total: 0,
        order_discount_total: 0,
        tax_total: 0,
        fee_total: 0,
        grand_total: 0,
        paid_total: 0,
        debt_remaining: 0,
        note: null,
        client_request_id: null,
        created_by: "",
        created_by_name: null,
        created_date: orderDate ?? "",
        updated_date: orderDate ?? "",
      });
    },
    [completedOrdersByCode, completedOrdersById, customerId, orderCompleteds],
  );

  const handleOpenPurchasedOrder = React.useCallback(
    (orderId: number, orderCode?: string) => {
      setServicesSheetOpen(false);
      setProductsSheetOpen(false);
      handleOpenHistoryOrder(orderId, orderCode);
    },
    [handleOpenHistoryOrder],
  );

  const handleOpenVoucherUsageCard = React.useCallback(
    (entry: CardUsageHistoryEntry) => {
      if (typeof entry.customerVoucherId !== "number") return;

      const matchedVoucher = customerVouchersById.get(entry.customerVoucherId);
      if (!matchedVoucher) return;

      setCardUsageSheetOpen(false);
      onSelectVoucher?.(matchedVoucher);
    },
    [customerVouchersById, onSelectVoucher],
  );

  return (
    <div className="flex w-[252px] min-w-0 shrink-0 flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm xl:w-[268px]">
      {/* <div className="p-4 border-b flex-shrink-0">
                <div className="flex items-center justify-center mb-3">
                  <div className="w-20 h-20 bg-[#e07f14] rounded-full flex items-center justify-center text-white text-2xl font-bold">
                    {currentCustomer?.points || 496}
                  </div>
                </div>
                <div className="text-center">
                  <h3 className="text-[#e07f14] font-semibold text-base mb-1">
                    Điểm thưởng
                  </h3>
                  <div className="text-[#888888] text-xs">
                    Tích lũy từ các giao dịch
                  </div>
                </div>
              </div> */}

      <div className="flex min-h-0 flex-1 flex-col">
        <div className="border-b border-slate-200 px-2.5 py-2 flex-shrink-0">
          <h3 className="text-[12px] font-semibold text-slate-900">
            Lịch sử giao dịch
          </h3>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          <div className="space-y-1">
            <HistorySectionCard
              title="Đơn hàng đã thực hiện"
              count={orderCompleted?.total_count || 0}
              dotClassName="bg-blue-500"
              countClassName="bg-blue-500"
              action="Mở"
              actionClassName="from-white to-blue-50 text-blue-700"
              onClick={() => setOrdersSheetOpen(true)}
            />

            <HistorySectionCard
              title="Các lần trả tiền"
              count={paymentHistory?.total_count || 0}
              dotClassName="bg-cyan-500"
              countClassName="bg-cyan-500"
              action="Mở"
              actionClassName="from-white to-cyan-50 text-cyan-700"
              onClick={() => setPaymentsSheetOpen(true)}
            />

            <HistorySectionCard
              title="Thẻ dịch vụ của khách"
              count={vouchers.length}
              dotClassName="bg-orange-500"
              countClassName="bg-orange-500"
              action="Mở"
              actionClassName="from-white to-amber-50 text-amber-700"
              onClick={() => setVouchersSheetOpen(true)}
            />

            <HistorySectionCard
              title="Lịch sử dùng thẻ"
              count={customerVoucherUsageHistory?.total_count ?? usedVoucherCount}
              dotClassName="bg-indigo-500"
              countClassName="bg-indigo-500"
              action="Mở"
              actionClassName="from-white to-indigo-50 text-indigo-700"
              onClick={() => setCardUsageSheetOpen(true)}
            />

            {/* Dịch vụ đã sử dụng */}
            <HistorySectionCard
              title="Dịch vụ đã sử dụng"
              count={groupedServices.length}
              dotClassName="bg-purple-500"
              countClassName="bg-purple-500"
              action="Mở"
              actionClassName="from-white to-violet-50 text-violet-700"
              onClick={() => setServicesSheetOpen(true)}
            />

            {/* Sản phẩm đã mua */}
            <HistorySectionCard
              title="Sản phẩm đã mua"
              count={groupedProducts.length}
              dotClassName="bg-green-500"
              countClassName="bg-green-500"
              action="Mở"
              actionClassName="from-white to-emerald-50 text-emerald-700"
              onClick={() => setProductsSheetOpen(true)}
            />

            {/* Hồ sơ ghi chú */}
            <HistorySectionCard
              title="Hồ sơ ghi chú"
              dotClassName="bg-orange-500"
              countClassName="bg-orange-500"
              action="Mở"
              actionClassName="from-white to-amber-50 text-amber-700"
              onClick={() => onOpenNotesModal()}
            />
          </div>
        </div>
      </div>
      <DebtOrdersSheet
        open={ordersSheetOpen}
        onOpenChange={setOrdersSheetOpen}
        items={orderCompleteds}
        mode="orders"
        isLoading={isLoadingOverview}
        title="Đơn hàng đã thực hiện"
        contentClassName="sm:max-w-xl overflow-y-auto bg-white p-4"
      />
      <DebtOrdersSheet
        open={paymentsSheetOpen}
        onOpenChange={setPaymentsSheetOpen}
        items={paymentHistoryItems}
        mode="payments"
        isLoading={paymentHistoryLoading}
        title="Các lần trả tiền"
        contentClassName="sm:max-w-xl overflow-y-auto bg-white p-4"
      />
      <DebtOrdersSheet
        open={vouchersSheetOpen}
        onOpenChange={setVouchersSheetOpen}
        mode="custom"
        title="Thẻ dịch vụ của khách"
        customContent={
          <div className="space-y-3">
            <div className="rounded-xl border border-slate-200 bg-gradient-to-r from-slate-50 to-amber-50 p-2.5">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div className="rounded-lg border border-white/80 bg-white/80 px-2.5 py-2">
                  <p className="text-[11px] leading-4 text-slate-500">Thẻ</p>
                  <p className="text-sm font-semibold text-slate-900">
                    {voucherStats.totalCount}
                  </p>
                </div>
                <div className="rounded-lg border border-white/80 bg-white/80 px-2.5 py-2">
                  <p className="text-[11px] leading-4 text-slate-500">Ngưng</p>
                  <p className="text-sm font-semibold text-slate-900">
                    {voucherStats.unavailableCount}
                  </p>
                </div>
                <div className="rounded-lg border border-white/80 bg-white/80 px-2.5 py-2">
                  <p className="text-[11px] leading-4 text-slate-500">
                    Đã phát sinh dùng
                  </p>
                  <p className="text-sm font-semibold text-indigo-800">
                    {usedVoucherCount}
                  </p>
                </div>
                <div className="rounded-lg border border-white/80 bg-white/80 px-2.5 py-2">
                  <p className="text-[11px] leading-4 text-slate-500">Giá trị còn</p>
                  <p className="text-sm font-semibold text-emerald-700">
                    {formatCurrencyVND(voucherStats.totalRemainingBalance)}
                  </p>
                </div>
              </div>
            </div>
            <VouchersList
              vouchers={vouchers}
              isLoading={isLoadingVouchers}
              onSelectVoucher={onSelectVoucher}
              showUsageMetrics={false}
            />
          </div>
        }
        contentClassName="sm:max-w-xl overflow-y-auto bg-white p-4"
      />
      <DebtOrdersSheet
        open={cardUsageSheetOpen}
        onOpenChange={setCardUsageSheetOpen}
        mode="custom"
        title="Lịch sử dùng thẻ"
        customContent={
          <div className="space-y-3">
            <div className="rounded-xl border border-slate-200 bg-gradient-to-r from-slate-50 to-indigo-50 p-2.5">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <div className="rounded-lg border border-white/80 bg-white/80 px-2.5 py-2">
                  <p className="text-[11px] leading-4 text-slate-500">Đơn dùng</p>
                  <p className="text-sm font-semibold text-slate-900">
                    {cardUsageStats.totalOrders}
                  </p>
                </div>
                <div className="rounded-lg border border-white/80 bg-white/80 px-2.5 py-2">
                  <p className="text-[11px] leading-4 text-slate-500">
                    Thẻ đã dùng
                  </p>
                  <p className="text-sm font-semibold text-indigo-800">
                    {cardUsageStats.totalVouchers}
                  </p>
                </div>
                <div className="rounded-lg border border-white/80 bg-white/80 px-2.5 py-2">
                  <p className="text-[11px] leading-4 text-slate-500">
                    Trừ thẻ tiền
                  </p>
                  <p className="text-sm font-semibold text-emerald-700">
                    {formatCurrencyVND(cardUsageStats.totalMoneyUsed)}
                  </p>
                </div>
              </div>
              {cardUsageStats.totalUses > 0 && (
                <p className="mt-2 text-xs text-slate-600">
                  Tổng lượt đã trừ từ thẻ dịch vụ/combo:{" "}
                  <span className="font-semibold text-indigo-700">
                    {cardUsageStats.totalUses}
                  </span>
                </p>
              )}
            </div>
            {vouchersWithoutUsageHistory.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[12px] font-semibold text-slate-900">
                      Thẻ chưa phát sinh sử dụng
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Các thẻ còn lại được gom chung vào lịch sử để theo dõi một chỗ.
                    </p>
                  </div>
                  <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                    {vouchersWithoutUsageHistory.length} thẻ
                  </span>
                </div>
                <VouchersList
                  vouchers={vouchersWithoutUsageHistory}
                  isLoading={isLoadingVouchers}
                  onSelectVoucher={onSelectVoucher}
                  showUsageMetrics={false}
                />
              </div>
            )}
            <CardUsageHistoryList
              entries={cardUsageHistory}
              isLoading={isCardUsageLoading}
              onSelectEntry={handleOpenVoucherUsageCard}
              onSelectSession={(session) =>
                handleOpenHistoryOrder(
                  session.orderId,
                  session.orderCode,
                  session.usedAt,
                )
              }
            />
          </div>
        }
        contentClassName="sm:max-w-2xl overflow-y-auto bg-white p-4"
      />
      <DebtOrdersSheet
        open={servicesSheetOpen}
        onOpenChange={setServicesSheetOpen}
        mode="custom"
        title="Dịch vụ đã sử dụng"
        customContent={
          <div className="space-y-3">
            <div className="bg-gradient-to-r from-slate-50 to-violet-50 border border-slate-200 rounded-lg p-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-600 mb-0.5">Tổng dịch vụ</p>
                  <p className="text-lg font-bold text-violet-800">
                    {serviceStats.totalItems}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-600 mb-0.5">Tổng lượt</p>
                  <p className="text-lg font-bold text-slate-900">
                    {serviceStats.totalQty}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-600 mb-0.5">Tổng tiền</p>
                  <p className="text-lg font-bold text-emerald-700">
                    {formatCurrencyVND(serviceStats.totalAmount)}
                  </p>
                </div>
              </div>
            </div>
            <ServicesList
              services={groupedServices}
              isLoading={isLoadingServices}
              onSelectOrderId={handleOpenPurchasedOrder}
            />
          </div>
        }
        contentClassName="sm:max-w-xl overflow-y-auto bg-white p-4"
      />
      <DebtOrdersSheet
        open={productsSheetOpen}
        onOpenChange={setProductsSheetOpen}
        mode="custom"
        title="Sản phẩm đã mua"
        customContent={
          <div className="space-y-3">
            <div className="bg-gradient-to-r from-slate-50 to-sky-50 border border-slate-200 rounded-lg p-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-600 mb-0.5">
                    Tổng sản phẩm
                  </p>
                  <p className="text-lg font-bold text-sky-800">
                    {productStats.totalItems}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-600 mb-0.5">
                    Tổng số lượng
                  </p>
                  <p className="text-lg font-bold text-slate-900">
                    {productStats.totalQty}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-600 mb-0.5">Tổng tiền</p>
                  <p className="text-lg font-bold text-emerald-700">
                    {formatCurrencyVND(productStats.totalAmount)}
                  </p>
                </div>
              </div>
            </div>
            <ProductsList
              products={groupedProducts}
              isLoading={isLoadingProducts}
              onSelectOrderId={handleOpenPurchasedOrder}
            />
          </div>
        }
        contentClassName="sm:max-w-xl overflow-y-auto bg-white p-4"
      />
      {selectedHistoryOrder && (
        <OrderDetailPanel
          order={selectedHistoryOrder}
          onClose={() => setSelectedHistoryOrder(null)}
        />
      )}
    </div>
  );
};
