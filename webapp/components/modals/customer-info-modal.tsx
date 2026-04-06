"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  CreditCard,
  Heart,
  Images,
  ShoppingBag,
  User,
  Wallet,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Customer,
  type GroupedPurchasedItem,
  groupPurchasedItems,
} from "@/lib/api/customers";
import { type IUsedVoucher } from "@/lib/api/voucher";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { formatCurrencyVND } from "@/lib/utils/currency";
import { getDateTime } from "@/lib/utils/time";
import {
  OrderStatus,
  OrderStatusLabel,
  PaymentMethod,
  PaymentMethodLabel,
} from "@/lib/types/enum";
import { Gender, GenderOptions, RankOptions } from "@/lib/types/customer";
import {
  CardType,
  getComboSummary,
  getVoucherInitialBalance,
  getVoucherInitialUses,
  getVoucherRemainingBalance,
  getVoucherRemainingUses,
  getVoucherUsedBalance,
  getVoucherUsedUses,
} from "@/lib/types/voucher";
import { useOrderCompleted, usePaymentHistory } from "@/queries/order";
import {
  useCustomer,
  usePurchasedProducts,
  usePurchasedServices,
} from "@/queries/useCustomers";
import { useGetUsedVouchers } from "@/queries/voucher";

interface CustomerInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
  customer?: Partial<Customer> | null;
  onEditCustomer: () => void;
  onCreateOrder: (options?: { isGuest?: boolean; gender?: Gender }) => void;
  allowGuest?: boolean;
  defaultGender?: Gender;
  defaultIsWalkIn?: boolean;
}

type CustomerInfoTab = "info" | "history" | "cards" | "favorites";
type DateTimeMode = Parameters<typeof getDateTime>[1];

const formatOptionalDate = (
  value?: string | null,
  mode: DateTimeMode = "date",
) => (value ? getDateTime(value, mode) : "-");

const formatCompactCurrency = (value?: number | null) =>
  formatCurrencyVND(Number(value || 0));

const getRankLabel = (rank?: number | null) =>
  RankOptions.find((option) => option.value === rank)?.label || "-";

const getOrderStatusBadgeClass = (status?: OrderStatus) => {
  switch (status) {
    case OrderStatus.Completed:
      return "border-emerald-200 bg-emerald-50 text-emerald-700";
    case OrderStatus.Processing:
      return "border-amber-200 bg-amber-50 text-amber-700";
    case OrderStatus.Pending:
      return "border-blue-200 bg-blue-50 text-blue-700";
    case OrderStatus.Canceled:
      return "border-rose-200 bg-rose-50 text-rose-700";
    default:
      return "border-slate-200 bg-slate-50 text-slate-600";
  }
};

const getCardStatusBadgeClass = (statusName?: string | null) => {
  const normalized = (statusName || "").toLowerCase();
  if (normalized.includes("sử dụng")) {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }
  if (normalized.includes("hết hạn") || normalized.includes("khóa")) {
    return "border-rose-200 bg-rose-50 text-rose-700";
  }
  if (normalized.includes("hoàn thành")) {
    return "border-blue-200 bg-blue-50 text-blue-700";
  }
  return "border-slate-200 bg-slate-50 text-slate-600";
};

const sortByNewestDate = <T,>(items: T[], getDate: (item: T) => string | null | undefined) =>
  [...items].sort((left, right) => {
    const leftTimestamp = Date.parse(getDate(left) || "");
    const rightTimestamp = Date.parse(getDate(right) || "");
    return (Number.isFinite(rightTimestamp) ? rightTimestamp : 0)
      - (Number.isFinite(leftTimestamp) ? leftTimestamp : 0);
  });

const sortGroupedItems = (items: GroupedPurchasedItem[]) =>
  [...items].sort((left, right) => {
    if (right.orderCount !== left.orderCount) {
      return right.orderCount - left.orderCount;
    }
    if (right.totalQty !== left.totalQty) {
      return right.totalQty - left.totalQty;
    }
    return right.totalAmount - left.totalAmount;
  });

const CUSTOMER_HISTORY_PAGE_SIZE = 500;

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "border-b-2 px-3.5 py-2 text-sm font-medium transition-colors",
        active
          ? "border-blue-600 text-blue-600"
          : "border-transparent text-slate-600 hover:text-slate-900",
      )}
    >
      {children}
    </button>
  );
}

function StatChip({
  label,
  value,
  className,
}: {
  label: string;
  value: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "inline-flex min-w-[128px] items-center justify-between gap-2 rounded-md border border-slate-200 bg-slate-50/80 px-2.5 py-1.5",
        className,
      )}
    >
      <div className="truncate text-[10px] uppercase tracking-[0.08em] text-slate-500">
        {label}
      </div>
      <div className="shrink-0 text-sm font-semibold text-slate-900">{value}</div>
    </div>
  );
}

function InfoField({
  label,
  value,
  className,
}: {
  label: string;
  value: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-md border border-slate-200 bg-slate-50/70 px-2.5 py-1.5",
        className,
      )}
    >
      <div className="text-[10px] uppercase tracking-[0.08em] text-slate-500">
        {label}
      </div>
      <div className="mt-0.5 break-words text-[13px] font-medium leading-5 text-slate-900">
        {value}
      </div>
    </div>
  );
}

function SectionCard({
  title,
  meta,
  children,
  className,
}: {
  title: string;
  meta?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-3 py-2">
        <h4 className="text-sm font-semibold text-slate-900">{title}</h4>
        {meta ? (
          <div className="text-xs font-medium text-slate-500">{meta}</div>
        ) : null}
      </div>
      <div className="p-2.5">{children}</div>
    </section>
  );
}

function EmptySection({
  icon,
  text,
}: {
  icon: ReactNode;
  text: string;
}) {
  return (
    <div className="flex min-h-[140px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/60 px-4 text-center">
      <div className="mb-2 text-slate-400">{icon}</div>
      <p className="text-sm text-slate-500">{text}</p>
    </div>
  );
}

export default function CustomerInfoModal({
  isOpen,
  onClose,
  customer,
  onEditCustomer,
  onCreateOrder,
  allowGuest = false,
  defaultGender = Gender.Other,
  defaultIsWalkIn = false,
}: CustomerInfoModalProps) {
  const [activeTab, setActiveTab] = useState<CustomerInfoTab>("info");
  const [isWalkIn, setIsWalkIn] = useState(defaultIsWalkIn);
  const [gender, setGender] = useState<Gender>(defaultGender);

  const customerId = customer?.id ? Number(customer.id) : 0;
  const shouldFetchCustomer = customerId > 0;

  const { data: customerDetails } = useCustomer(
    shouldFetchCustomer ? customerId : undefined,
    {
      enabled: isOpen && shouldFetchCustomer,
    },
  );
  const { data: usedCards, isLoading: isLoadingCards } = useGetUsedVouchers(
    {
      customer_id: shouldFetchCustomer ? customerId : undefined,
      page_size: 30,
    },
    { enabled: isOpen && shouldFetchCustomer },
  );
  const { data: orderCompleted, isLoading: isLoadingOrders } = useOrderCompleted(
    {
      customer_id: customerId,
      page_index: 1,
      page_size: CUSTOMER_HISTORY_PAGE_SIZE,
      statuses: [OrderStatus.Completed, OrderStatus.Pending],
    },
    {
      enabled: isOpen && shouldFetchCustomer,
    },
  );
  const { data: paymentHistory, isLoading: isLoadingPayments } =
    usePaymentHistory({
      customer_id: customerId,
      page_index: 1,
      page_size: CUSTOMER_HISTORY_PAGE_SIZE,
    }, {
      enabled: isOpen && shouldFetchCustomer,
    });
  const { data: purchasedServices, isLoading: isLoadingServices } =
    usePurchasedServices(customerId, {
      page_index: 1,
      page_size: 50,
    }, {
      enabled: isOpen && shouldFetchCustomer,
    });
  const { data: purchasedProducts, isLoading: isLoadingProducts } =
    usePurchasedProducts(customerId, {
      page_index: 1,
      page_size: 50,
    }, {
      enabled: isOpen && shouldFetchCustomer,
    });

  const usedCardsData = useMemo(
    () => usedCards?.pages?.flatMap((page) => page.items) ?? [],
    [usedCards?.pages],
  );

  const recentOrders = useMemo(
    () =>
      sortByNewestDate(
        orderCompleted?.items ?? [],
        (item) => item.updated_date || item.created_date,
      ),
    [orderCompleted?.items],
  );

  const recentPayments = useMemo(
    () =>
      sortByNewestDate(
        paymentHistory?.items ?? [],
        (item) => item.payment_date,
      ),
    [paymentHistory?.items],
  );

  const mergedTransactions = useMemo(() => {
    type RecentOrder = NonNullable<typeof orderCompleted>["items"][number];
    type RecentPayment = NonNullable<typeof paymentHistory>["items"][number];

    const getOrderKey = (input: {
      orderId?: number | null;
      orderCode?: string | null;
    }) => {
      if (Number.isFinite(input.orderId)) {
        return `order:${Number(input.orderId)}`;
      }
      if (input.orderCode) {
        return `code:${input.orderCode}`;
      }
      return null;
    };

    const transactionMap = new Map<
      string,
      {
        key: string;
        order?: RecentOrder;
        payments: RecentPayment[];
        latestActivityAt?: string;
      }
    >();

    recentOrders.forEach((order) => {
      const key = getOrderKey({ orderId: order.id, orderCode: order.code }) ?? `order:${order.id}`;
      transactionMap.set(key, {
        key,
        order,
        payments: [],
        latestActivityAt: order.updated_date || order.created_date,
      });
    });

    recentPayments.forEach((payment) => {
      const key =
        getOrderKey({
          orderId: payment.order_id,
          orderCode: payment.order_code,
        }) ?? `payment:${payment.payment_id}`;

      const existing = transactionMap.get(key);
      const nextLatestActivityAt = [existing?.latestActivityAt, payment.payment_date]
        .filter(Boolean)
        .sort((left, right) => Date.parse(right as string) - Date.parse(left as string))[0];

      transactionMap.set(key, {
        key,
        order: existing?.order,
        payments: [...(existing?.payments ?? []), payment],
        latestActivityAt: nextLatestActivityAt,
      });
    });

    return Array.from(transactionMap.values())
      .map((entry) => {
        const sortedPayments = sortByNewestDate(
          entry.payments,
          (payment) => payment.payment_date,
        );
        const latestPayment = sortedPayments[0];
        const paymentTotal = sortedPayments.reduce(
          (sum, payment) => sum + Number(payment.amount || 0),
          0,
        );
        const latestOrderActivity =
          entry.order?.updated_date || entry.order?.created_date;
        const latestActivityAt = [entry.latestActivityAt, latestOrderActivity]
          .filter(Boolean)
          .sort((left, right) => Date.parse(right as string) - Date.parse(left as string))[0];

        return {
          ...entry,
          payments: sortedPayments,
          latestPayment,
          paymentTotal,
          latestActivityAt,
        };
      })
      .sort((left, right) => {
        const leftTs = Date.parse(left.latestActivityAt || "");
        const rightTs = Date.parse(right.latestActivityAt || "");
        return (Number.isFinite(rightTs) ? rightTs : 0) - (Number.isFinite(leftTs) ? leftTs : 0);
      });
  }, [orderCompleted, paymentHistory, recentOrders, recentPayments]);

  const favoriteServices = useMemo(
    () =>
      sortGroupedItems(groupPurchasedItems(purchasedServices?.items ?? [])).slice(0, 12),
    [purchasedServices?.items],
  );

  const favoriteProducts = useMemo(
    () =>
      sortGroupedItems(groupPurchasedItems(purchasedProducts?.items ?? [])).slice(0, 12),
    [purchasedProducts?.items],
  );

  const sortedCards = useMemo(
    () =>
      sortByNewestDate(
        usedCardsData,
        (card) => card.last_used_at || card.issued_at,
      ),
    [usedCardsData],
  );

  const displayName = useMemo(() => {
    const name = (customerDetails?.full_name || customer?.name || "Khách lẻ").trim();
    return name || "Khách lẻ";
  }, [customer?.name, customerDetails?.full_name]);

  const displayBranch = useMemo(() => {
    const detailBranches =
      customerDetails?.branches
        ?.map((branch) => branch.branch_name)
        .filter(Boolean)
        .join(", ") || "";
    return detailBranches || customer?.branches || "Không có";
  }, [customer?.branches, customerDetails?.branches]);

  const customerCode = customerDetails?.code || customer?.code || "-";
  const rankLabel = getRankLabel(customerDetails?.rank);

  const lastVisitAt = useMemo(() => {
    const timestamps = [
      ...recentOrders.map((item) => item.updated_date || item.created_date),
      ...recentPayments.map((item) => item.payment_date),
      customerDetails?.updated_date,
    ]
      .filter(Boolean)
      .map((value) => Date.parse(value as string))
      .filter((value) => Number.isFinite(value));

    if (!timestamps.length) return "-";

    return getDateTime(new Date(Math.max(...timestamps)).toISOString(), "datetime");
  }, [customerDetails?.updated_date, recentOrders, recentPayments]);

  useEffect(() => {
    setIsWalkIn(defaultIsWalkIn);
    setGender(defaultGender);
  }, [defaultGender, defaultIsWalkIn, isOpen]);

  if (!isOpen) return null;

  const handleCreateOrder = () => {
    onCreateOrder({ isGuest: allowGuest ? isWalkIn : false, gender });
    onClose();
  };

  const getCardTheme = (cardType: CardType) => {
    switch (cardType) {
      case CardType.ByAmount:
        return {
          badge: "border-emerald-200 bg-emerald-50 text-emerald-700",
          primary: "text-emerald-700",
        };
      case CardType.Combo:
        return {
          badge: "border-violet-200 bg-violet-50 text-violet-700",
          primary: "text-violet-700",
        };
      default:
        return {
          badge: "border-amber-200 bg-amber-50 text-amber-700",
          primary: "text-amber-700",
        };
    }
  };

  const getCardTypeLabel = (usedCard: IUsedVoucher) => {
    switch (usedCard.type) {
      case CardType.ByAmount:
        return "Thẻ tiền";
      case CardType.Combo:
        return "Thẻ combo";
      default:
        return usedCard.type_name || "Thẻ số lần";
    }
  };

  const getPrimaryCardValue = (usedCard: IUsedVoucher) => {
    if (usedCard.type === CardType.ByUsageCount) {
      return `${getVoucherInitialUses(usedCard)} lần`;
    }

    if (usedCard.type === CardType.ByAmount) {
      return formatCurrencyVND(getVoucherInitialBalance(usedCard));
    }

    const comboSummary = getComboSummary(usedCard.combo_items, usedCard.services);
    return comboSummary.totalItems > 0
      ? `${comboSummary.totalItems} hạng mục`
      : usedCard.type_name || "Thẻ combo";
  };

  const getUsedCardValue = (usedCard: IUsedVoucher) => {
    if (usedCard.type === CardType.ByUsageCount) {
      return `${getVoucherUsedUses(usedCard)} lần`;
    }

    if (usedCard.type === CardType.ByAmount) {
      return formatCurrencyVND(getVoucherUsedBalance(usedCard));
    }

    const comboSummary = getComboSummary(usedCard.combo_items, usedCard.services);
    const usedQuantity = Math.max(
      0,
      comboSummary.totalQuantity - comboSummary.remainingQuantity,
    );
    return `${usedQuantity} đơn vị`;
  };

  const getRemainingCardValue = (usedCard: IUsedVoucher) => {
    if (usedCard.type === CardType.ByUsageCount) {
      return `${getVoucherRemainingUses(usedCard)} / ${getVoucherInitialUses(usedCard)} lần`;
    }

    if (usedCard.type === CardType.ByAmount) {
      return formatCurrencyVND(getVoucherRemainingBalance(usedCard));
    }

    const comboSummary = getComboSummary(usedCard.combo_items, usedCard.services);
    return comboSummary.totalItems > 0
      ? `${comboSummary.remainingItems}/${comboSummary.totalItems} hạng mục`
      : usedCard.type_name || "Thẻ combo";
  };

  const renderFavoriteItems = (items: GroupedPurchasedItem[], emptyText: string) => {
    if (!items.length) {
      return (
        <EmptySection
          icon={<Heart className="mx-auto h-8 w-8" />}
          text={emptyText}
        />
      );
    }

    return (
      <div className="space-y-2">
        {items.map((item) => (
          <div
            key={`${item.refId ?? item.nameSnapshot}-${item.latestOrderCode}`}
            className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2"
          >
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-slate-900">
                {item.nameSnapshot || item.code || "Không xác định"}
              </div>
              <div className="mt-0.5 flex flex-wrap gap-x-2 gap-y-1 text-xs text-slate-500">
                {item.code ? <span>{item.code}</span> : null}
                <span>{item.orderCount} đơn</span>
                <span>Mới nhất {formatOptionalDate(item.lastPurchasedAt)}</span>
                {item.latestOrderCode ? <span>{item.latestOrderCode}</span> : null}
              </div>
            </div>
            <div className="shrink-0 text-right">
              <div className="text-sm font-semibold text-slate-900">
                {item.totalQty} lượt
              </div>
              <div className="text-xs text-slate-500">
                {formatCompactCurrency(item.totalAmount)}
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-sm">
      <div className="flex h-[88vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-blue-50 to-indigo-50 px-4 py-2.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-r from-blue-500 to-indigo-600">
              <User className="h-4.5 w-4.5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Thông tin khách hàng
              </h2>
              <p className="text-xs text-slate-600">
                Khởi tạo lúc{" "}
                {customerDetails?.created_date
                  ? getDateTime(customerDetails.created_date)
                  : getDateTime()}
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="text-slate-500 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        <div className="border-b border-slate-100 px-4 py-3">
          <div className="flex items-start gap-3">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-slate-600 to-slate-700">
              <span className="text-xl font-bold text-white">
                {displayName.charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="truncate text-xl font-semibold text-slate-900">
                  {displayName.toUpperCase()}
                </h3>
                <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                  {customerCode}
                </span>
                <span className="rounded-full border border-violet-200 bg-violet-50 px-2.5 py-0.5 text-xs font-medium text-violet-700">
                  {rankLabel}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-slate-600">
                <span>{customerDetails?.phone_number || customer?.phone || "-"}</span>
                <span>{customerDetails?.email || customer?.email || "-"}</span>
                <span>{displayBranch}</span>
                <span>Gần nhất: {lastVisitAt}</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <StatChip
                  label="Tổng đơn"
                  value={orderCompleted?.total_count ?? 0}
                />
                <StatChip
                  label="Đã thanh toán"
                  value={formatCompactCurrency(
                    paymentHistory?.total_amount ?? orderCompleted?.total_paid,
                  )}
                />
                <StatChip
                  label="Thẻ đã cấp"
                  value={usedCardsData.length}
                />
                <StatChip
                  label="Mục ưa thích"
                  value={favoriteServices.length + favoriteProducts.length}
                />
              </div>
            </div>
            <div className="shrink-0 rounded-lg bg-orange-500 px-3 py-2 text-center text-white">
              <div className="text-2xl font-bold leading-none">{customer?.points ?? 0}</div>
              <div className="mt-1 text-xs font-medium uppercase tracking-[0.08em]">
                Điểm thưởng
              </div>
            </div>
          </div>
        </div>

        <div className="border-b border-slate-100">
          <div className="flex">
            <TabButton
              active={activeTab === "info"}
              onClick={() => setActiveTab("info")}
            >
              Thông tin cá nhân
            </TabButton>
            <TabButton
              active={activeTab === "history"}
              onClick={() => setActiveTab("history")}
            >
              L.Sử giao dịch
            </TabButton>
            <TabButton
              active={activeTab === "cards"}
              onClick={() => setActiveTab("cards")}
            >
              Thẻ dịch vụ
            </TabButton>
            <TabButton
              active={activeTab === "favorites"}
              onClick={() => setActiveTab("favorites")}
            >
              Sản phẩm ưa thích
            </TabButton>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto bg-slate-50/40">
          <div className="p-4">
            {activeTab === "info" && (
              <div className="space-y-4">
                {allowGuest ? (
                  <SectionCard title="Tạo đơn nhanh">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                      <div className="flex items-start gap-3">
                        <Checkbox
                          id="walk-in-customer"
                          checked={isWalkIn}
                          onCheckedChange={(checked) =>
                            setIsWalkIn(Boolean(checked))
                          }
                          className="mt-0.5"
                        />
                        <div>
                          <label
                            htmlFor="walk-in-customer"
                            className="text-sm font-semibold text-slate-900"
                          >
                            Khách lẻ
                          </label>
                          <p className="text-xs text-slate-500">
                            Bật chế độ tạo đơn nhanh, không cần nhập đầy đủ hồ sơ.
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {GenderOptions.map((option) => (
                          <Button
                            key={option.value}
                            type="button"
                            size="sm"
                            variant={
                              gender === option.value ? "default" : "outline"
                            }
                            className={cn(
                              "h-8 text-xs",
                              gender === option.value
                                ? "bg-blue-600 text-white hover:bg-blue-700"
                                : "text-slate-700",
                            )}
                            onClick={() => setGender(option.value)}
                          >
                            {option.label}
                          </Button>
                        ))}
                      </div>
                    </div>
                  </SectionCard>
                ) : null}

                <div className="grid gap-3 xl:grid-cols-[1.2fr_1fr]">
                  <SectionCard title="Thông tin chi tiết">
                    <div className="grid gap-1.5 sm:grid-cols-2 xl:grid-cols-3">
                      <InfoField
                        label="Giới tính"
                        value={
                          GenderOptions.find((option) =>
                            isWalkIn
                              ? option.value === gender
                              : option.value === customerDetails?.gender,
                          )?.label || "-"
                        }
                      />
                      <InfoField
                        label="Ngày sinh"
                        value={formatOptionalDate(customerDetails?.birth_date)}
                      />
                      <InfoField
                        label="Facebook"
                        value={customerDetails?.facebook || "-"}
                      />
                      <InfoField
                        label="Số ĐT Zalo"
                        value={customerDetails?.zalo_number || "-"}
                      />
                      <InfoField
                        label="Website"
                        value={customerDetails?.web_site || "-"}
                      />
                      <InfoField
                        label="Địa chỉ"
                        value={
                          [
                            customerDetails?.address_line,
                            customerDetails?.district,
                            customerDetails?.city,
                          ]
                            .filter(Boolean)
                            .join(", ") || "-"
                        }
                        className="sm:col-span-2 xl:col-span-3"
                      />
                    </div>
                  </SectionCard>

                  <SectionCard title="Thông tin khác">
                    <div className="grid gap-1.5 sm:grid-cols-2">
                      <InfoField
                        label="Chiều cao"
                        value={customerDetails?.height ? `${customerDetails.height}` : "-"}
                      />
                      <InfoField
                        label="Cân nặng"
                        value={customerDetails?.weight ? `${customerDetails.weight}` : "-"}
                      />
                      <InfoField
                        label="Nghề nghiệp"
                        value={customerDetails?.job_title || customer?.occupation || "-"}
                      />
                      <InfoField
                        label="Công ty"
                        value={customerDetails?.company_name || customer?.company || "-"}
                      />
                      <InfoField
                        label="Ngày tạo"
                        value={formatOptionalDate(customerDetails?.created_date, "datetime")}
                      />
                      <InfoField
                        label="Cập nhật"
                        value={formatOptionalDate(customerDetails?.updated_date, "datetime")}
                      />
                      <InfoField
                        label="Mô tả"
                        value={
                          customerDetails?.description ? (
                            <span className="whitespace-pre-line">
                              {customerDetails.description}
                            </span>
                          ) : (
                            "-"
                          )
                        }
                        className="sm:col-span-2"
                      />
                    </div>
                  </SectionCard>
                </div>
              </div>
            )}

            {activeTab === "history" && (
              <div className="space-y-4">
                <SectionCard
                  title="Tất cả đơn hàng"
                  meta={`${orderCompleted?.total_count ?? mergedTransactions.length} đơn`}
                >
                  {isLoadingOrders || isLoadingPayments ? (
                    <div className="text-sm text-slate-500">Đang tải dữ liệu...</div>
                  ) : mergedTransactions.length ? (
                    <div className="space-y-2">
                      {mergedTransactions.map((entry) => {
                        const order = entry.order;
                        const latestPayment = entry.latestPayment;
                        const debtAmount = Math.max(
                          0,
                          Number(order?.grand_total || 0) - Number(order?.paid_total || 0),
                        );
                        const paymentSummary =
                          entry.payments.length === 0
                            ? null
                            : entry.payments.length === 1
                              ? (() => {
                                const methodLabel =
                                  latestPayment?.method !== undefined
                                    ? PaymentMethodLabel[latestPayment.method as PaymentMethod]
                                    : latestPayment?.method_text || "Khác";
                                return `Thanh toán: ${methodLabel} ${formatCompactCurrency(
                                  latestPayment?.amount,
                                )}`;
                              })()
                              : `Thanh toán: ${entry.payments.length} lần • ${formatCompactCurrency(entry.paymentTotal)}`;

                        return (
                          <div
                            key={entry.key}
                            className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2.5"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="truncate text-sm font-semibold text-slate-900">
                                  {order?.code || latestPayment?.order_code || "Thanh toán"}
                                </span>
                                {order ? (
                                  <span
                                    className={cn(
                                      "inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium",
                                      getOrderStatusBadgeClass(order.status),
                                    )}
                                  >
                                    {OrderStatusLabel[order.status] || "Không xác định"}
                                  </span>
                                ) : (
                                  <span className="inline-flex rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700">
                                    Thanh toán
                                  </span>
                                )}
                              </div>

                              <div className="mt-1 flex flex-wrap gap-x-2 gap-y-1 text-xs text-slate-500">
                                <span>
                                  {formatOptionalDate(
                                    entry.latestActivityAt ||
                                      order?.created_date ||
                                      latestPayment?.payment_date,
                                    "datetime",
                                  )}
                                </span>
                                {order ? (
                                  <span>Đã trả {formatCompactCurrency(order.paid_total)}</span>
                                ) : null}
                                {latestPayment?.status_text ? (
                                  <span>{latestPayment.status_text}</span>
                                ) : null}
                              </div>

                              {paymentSummary ? (
                                <div className="mt-1 text-xs text-slate-600">
                                  {paymentSummary}
                                </div>
                              ) : null}

                              {latestPayment?.note_text ? (
                                <div className="mt-1 truncate text-xs text-slate-500">
                                  {latestPayment.note_text}
                                </div>
                              ) : null}
                            </div>

                            <div className="shrink-0 text-right">
                              <div className="text-sm font-semibold text-slate-900">
                                {order
                                  ? formatCompactCurrency(order.grand_total)
                                  : formatCompactCurrency(entry.paymentTotal)}
                              </div>
                              <div className="text-xs text-slate-500">
                                {order
                                  ? `Nợ ${formatCompactCurrency(debtAmount)}`
                                  : `Đã trả ${formatCompactCurrency(entry.paymentTotal)}`}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <EmptySection
                      icon={<ShoppingBag className="mx-auto h-8 w-8" />}
                      text="Chưa có lịch sử giao dịch."
                    />
                  )}
                </SectionCard>
              </div>
            )}

            {activeTab === "cards" && (
              <div className="space-y-4">
                <SectionCard
                  title="Danh sách thẻ dịch vụ"
                  meta={`${sortedCards.length} thẻ`}
                >
                  {isLoadingCards ? (
                    <div className="text-sm text-slate-500">Đang tải dữ liệu...</div>
                  ) : sortedCards.length ? (
                    <div className="grid gap-2 xl:grid-cols-2">
                      {sortedCards.map((usedCard) => (
                        <div
                          key={usedCard.id}
                          className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={cn(
                                  "inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium",
                                  getCardTheme(usedCard.type).badge,
                                )}
                              >
                                {getCardTypeLabel(usedCard)}
                              </span>
                              {usedCard.status_name ? (
                                <span
                                  className={cn(
                                    "inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium",
                                    getCardStatusBadgeClass(usedCard.status_name),
                                  )}
                                >
                                  {usedCard.status_name}
                                </span>
                              ) : null}
                            </div>
                            <div className="mt-1 truncate text-sm font-semibold text-slate-900">
                              {usedCard.voucher_name}
                            </div>
                            <div className="mt-1 flex flex-wrap gap-x-2 gap-y-1 text-xs text-slate-500">
                              <span>{usedCard.code || "Chưa có mã thẻ"}</span>
                              <span>Ngày cấp {formatOptionalDate(usedCard.issued_at)}</span>
                              <span>
                                HSD{" "}
                                {usedCard.expire_at
                                  ? formatOptionalDate(usedCard.expire_at)
                                  : "Vô thời hạn"}
                              </span>
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            <div
                              className={cn(
                                "text-sm font-semibold",
                                getCardTheme(usedCard.type).primary,
                              )}
                            >
                              {getRemainingCardValue(usedCard)}
                            </div>
                            <div className="text-xs text-slate-500">
                              Gốc {getPrimaryCardValue(usedCard)}
                            </div>
                            <div className="text-xs text-slate-500">
                              Đã dùng {getUsedCardValue(usedCard)}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptySection
                      icon={<CreditCard className="mx-auto h-8 w-8" />}
                      text="Khách hàng chưa có thẻ dịch vụ."
                    />
                  )}
                </SectionCard>
              </div>
            )}

            {activeTab === "favorites" && (
              <div className="space-y-4">
                <div className="grid gap-4 xl:grid-cols-2">
                  <SectionCard
                    title="Dịch vụ đã mua"
                    meta={`${favoriteServices.length}/${purchasedServices?.totalCount ?? 0}`}
                  >
                    {isLoadingServices ? (
                      <div className="text-sm text-slate-500">Đang tải dữ liệu...</div>
                    ) : (
                      renderFavoriteItems(
                        favoriteServices,
                        "Chưa có lịch sử mua dịch vụ.",
                      )
                    )}
                  </SectionCard>

                  <SectionCard
                    title="Sản phẩm đã mua"
                    meta={`${favoriteProducts.length}/${purchasedProducts?.totalCount ?? 0}`}
                  >
                    {isLoadingProducts ? (
                      <div className="text-sm text-slate-500">Đang tải dữ liệu...</div>
                    ) : (
                      renderFavoriteItems(
                        favoriteProducts,
                        "Chưa có lịch sử mua sản phẩm.",
                      )
                    )}
                  </SectionCard>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex shrink-0 justify-end gap-3 border-t border-slate-100 bg-slate-50 px-5 py-3.5">
          <Button
            variant="outline"
            onClick={onEditCustomer}
            disabled={!customer?.id}
            className="bg-orange-500 px-5 text-white hover:bg-orange-600"
          >
            <Images className="mr-2 h-4 w-4" />
            Xem ảnh khách hàng
          </Button>
          <Button
            onClick={handleCreateOrder}
            className="bg-gradient-to-r from-blue-500 to-indigo-600 px-5 text-white hover:from-blue-600 hover:to-indigo-700"
          >
            <ShoppingBag className="mr-2 h-4 w-4" />
            Tạo Đơn Hàng
          </Button>
          <Button
            variant="outline"
            className="bg-blue-500 px-5 text-white hover:bg-blue-600"
          >
            <User className="mr-2 h-4 w-4" />
            Hồ sơ ghi chú
          </Button>
        </div>
      </div>
    </div>
  );
}
