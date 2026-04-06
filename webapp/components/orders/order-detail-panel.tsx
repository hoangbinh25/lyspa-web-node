"use client";

import React, { Fragment } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import type { IOrderListItem } from "@/lib/api/order";
import {
  OrderStatus,
  PaymentMethod,
  PaymentMethodLabel,
  PaymentStatus,
  TransactionStatus,
} from "@/lib/types/enum";
import { getDateTime } from "@/lib/utils/time";
import { useGetDebtRemaining, useGetOrderDetail } from "@/queries/order";
import { useGetBranchList } from "@/queries/branches";
import { useCustomer } from "@/queries/useCustomers";
import { useCompleteOrder } from "@/queries/order";
import {
  Clock,
  CreditCard,
  X,
  Package,
  Wallet,
  UserCheck,
  CheckCircle,
  ShoppingBag,
  DollarSign,
  History,
  Building2,
  StickyNote,
  Percent,
  Banknote,
  MessageSquare,
  ClipboardList,
  Pencil,
  Phone,
  Star,
  User,
  Ticket,
  BadgePercent,
  Coins,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  getVoucherInitialUses,
  getVoucherRemainingUses,
} from "@/lib/types/voucher";
import { ORDER_ADJUSTMENT_APPROVAL_ENABLED } from "@/lib/utils/order-features";
import {
  calculateCashChange,
  getPaymentAmount,
  getPaymentMethodValue,
  isCashPaymentMethod,
} from "@/lib/utils/payment";
import { DebtUpdateModal } from "./debt-update-modal";
import OrderAdjustmentHistorySheet from "./order-adjustment-history-sheet";
import { OrderItemType, OrderItemTypeLabel } from "@/lib/types/enum";

export interface OrderDetailPanelPaymentContext {
  paymentId?: number | null;
  paymentDate?: string | null;
  methodLabel?: string | null;
  amount?: number | null;
  isDebtRepayment?: boolean;
  noteText?: string | null;
}

interface OrderDetailPanelProps {
  order: IOrderListItem;
  onClose: () => void;
  selectedPaymentContext?: OrderDetailPanelPaymentContext | null;
}

const normalizePaymentStatus = (status: unknown) => {
  if (typeof status === "number") return status;
  if (typeof status === "string") return status.trim().toLowerCase();
  return status;
};

const isCancelledPaymentStatus = (status: unknown) => {
  const normalized = normalizePaymentStatus(status);
  if (typeof normalized === "number") {
    return normalized === TransactionStatus.Cancelled;
  }
  return typeof normalized === "string"
    ? normalized.includes("cancel")
    : false;
};

const isPaidPaymentStatus = (status: unknown) => {
  const normalized = normalizePaymentStatus(status);
  if (typeof normalized === "number") {
    return (
      normalized === PaymentStatus.Completed ||
      normalized === TransactionStatus.Completed
    );
  }
  return typeof normalized === "string"
    ? normalized === "paid" ||
    normalized === "completed" ||
    normalized === "complete"
    : false;
};

const hasPaymentStatus = (status: unknown) => {
  if (status === null || status === undefined) return false;
  if (typeof status === "string" && status.trim() === "") return false;
  return true;
};

const isSettledPaymentStatus = (status: unknown) => {
  if (!hasPaymentStatus(status)) return true;
  if (isCancelledPaymentStatus(status)) return false;
  return isPaidPaymentStatus(status);
};

const parsePaymentSnapshot = (raw: unknown) => {
  if (!raw) return null;
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }
  return typeof raw === "object" ? raw : null;
};

const getVoucherPaymentLabel = (snapshot: any): string | null => {
  if (!snapshot || typeof snapshot !== "object") return null;

  const voucherInfor = snapshot?.voucherInfor ?? snapshot?.VoucherInfor ?? {};
  const voucherMoneyApplied =
    snapshot?.voucherMoneyApplied ?? snapshot?.VoucherMoneyApplied ?? [];
  const moneyEntries = Array.isArray(voucherInfor?.money) ? voucherInfor.money : [];
  const timesEntries = Array.isArray(voucherInfor?.times) ? voucherInfor.times : [];
  const comboEntries = Array.isArray(voucherInfor?.combo) ? voucherInfor.combo : [];
  const appliedAmount = Array.isArray(voucherMoneyApplied)
    ? voucherMoneyApplied.reduce(
      (sum: number, entry: any) => sum + (Number(entry?.amount) || 0),
      0,
    )
    : 0;

  if (appliedAmount > 0 || moneyEntries.length > 0) {
    return "Thẻ tiền";
  }
  if (comboEntries.length > 0 && timesEntries.length === 0) {
    return "Thẻ combo";
  }
  if (timesEntries.length > 0 && comboEntries.length === 0) {
    return "Thẻ dịch vụ";
  }
  if (comboEntries.length > 0 || timesEntries.length > 0) {
    return "Thẻ dịch vụ";
  }

  return null;
};

const getDebtRepaymentSnapshot = (payment: any) => {
  const snapshot = parsePaymentSnapshot(
    payment?.payment_breakdown_snapshot ?? payment?.paymentBreakdownSnapshot,
  );
  if (!snapshot || typeof snapshot !== "object") return null;

  const type = snapshot?.type ?? snapshot?.Type;
  if (type !== "debt_repayment") return null;

  const rawBatchId = snapshot?.batchId ?? snapshot?.BatchId;
  const rawBatchTotal =
    snapshot?.batchTotal ?? snapshot?.BatchTotal ?? snapshot?.amount ?? snapshot?.Amount;
  const rawBatchMethodCount =
    snapshot?.batchMethodCount ?? snapshot?.BatchMethodCount;

  return {
    batchId:
      typeof rawBatchId === "string" && rawBatchId.trim()
        ? rawBatchId.trim()
        : null,
    batchTotal:
      typeof rawBatchTotal === "number" && Number.isFinite(rawBatchTotal)
        ? rawBatchTotal
        : getPaymentAmount(payment),
    batchMethodCount:
      typeof rawBatchMethodCount === "number" && Number.isFinite(rawBatchMethodCount)
        ? rawBatchMethodCount
        : 1,
  };
};

const resolvePaymentMethodLabel = (payment: any): string => {
  const rawMethod =
    payment?.method ??
    payment?.payment_method ??
    payment?.paymentMethod ??
    payment?.payment_method_id;
  const snapshot = parsePaymentSnapshot(
    payment?.payment_breakdown_snapshot ?? payment?.paymentBreakdownSnapshot,
  );
  const voucherPaymentLabel = getVoucherPaymentLabel(snapshot);

  if (
    voucherPaymentLabel &&
    (rawMethod === PaymentMethod.Multiple || rawMethod === "Nhiều hình thức")
  ) {
    return voucherPaymentLabel;
  }

  if (typeof rawMethod === "number") {
    return PaymentMethodLabel[rawMethod as PaymentMethod] || "Khác";
  }
  if (typeof rawMethod === "string" && rawMethod.trim()) {
    return rawMethod;
  }

  return voucherPaymentLabel || "Khác";
};

const getPaymentStatusValue = (payment: any): unknown =>
  payment?.payment_status ??
  payment?.paymentStatus ??
  payment?.status ??
  payment?.transaction_status ??
  payment?.transactionStatus;

const getPaymentCreatedDateValue = (payment: any): string =>
  payment?.created_date ??
  payment?.createdDate ??
  payment?.date ??
  payment?.payment_date ??
  payment?.paymentDate ??
  "";

const getPaymentSortTimestamp = (value?: string | null) => {
  if (!value) return Number.MAX_SAFE_INTEGER;
  const timestamp = new Date(value).getTime();
  return Number.isFinite(timestamp) ? timestamp : Number.MAX_SAFE_INTEGER;
};

const isDebtMarkerCandidate = (payment: any) => {
  const amount = getPaymentAmount(payment);
  if (!(amount > 0)) return false;

  const status = getPaymentStatusValue(payment);
  if (isPaidPaymentStatus(status)) return false;

  const debtStatus = payment?.debt_status ?? payment?.debtStatus;
  const normalizedStatus = normalizePaymentStatus(status);
  const normalizedDebtStatus =
    typeof debtStatus === "string" ? debtStatus.trim().toLowerCase() : debtStatus;
  return (
    debtStatus === 0 ||
    debtStatus === "0" ||
    normalizedDebtStatus === "yes" ||
    normalizedDebtStatus === "debt" ||
    normalizedDebtStatus === "có nợ" ||
    normalizedDebtStatus === "co no" ||
    normalizedStatus === PaymentStatus.Unpaid ||
    normalizedStatus === "unpaid" ||
    isCancelledPaymentStatus(status)
  );
};

const summarizeSettledPaymentAmounts = (payment: any) => {
  const totalAmount = getPaymentAmount(payment);
  if (!(totalAmount > 0)) {
    return { total: 0, cash: 0 };
  }

  const rawMethod = getPaymentMethodValue(payment);
  const snapshot = parsePaymentSnapshot(
    payment?.payment_breakdown_snapshot ?? payment?.paymentBreakdownSnapshot,
  );
  const snapshotAdditionalPayments = Array.isArray(
    snapshot?.additionalPayments ?? snapshot?.AdditionalPayments,
  )
    ? snapshot.additionalPayments ?? snapshot.AdditionalPayments
    : [];
  const snapshotVoucherMoneyApplied = Array.isArray(
    snapshot?.voucherMoneyApplied ?? snapshot?.VoucherMoneyApplied,
  )
    ? snapshot.voucherMoneyApplied ?? snapshot.VoucherMoneyApplied
    : [];

  const snapshotAdditionalTotal = snapshotAdditionalPayments.reduce(
    (sum: number, entry: any) => sum + getPaymentAmount(entry),
    0,
  );
  const snapshotCashTotal = snapshotAdditionalPayments.reduce(
    (sum: number, entry: any) =>
      sum +
      (isCashPaymentMethod(getPaymentMethodValue(entry))
        ? getPaymentAmount(entry)
        : 0),
    0,
  );
  const voucherMoneyTotal = snapshotVoucherMoneyApplied.reduce(
    (sum: number, entry: any) => sum + (Number(entry?.amount) || 0),
    0,
  );
  const snapshotAssignedTotal = snapshotAdditionalTotal + voucherMoneyTotal;
  const fallbackCashAmount = isCashPaymentMethod(rawMethod)
    ? Math.max(totalAmount - snapshotAssignedTotal, 0)
    : 0;

  return {
    total: totalAmount,
    cash: snapshotCashTotal + fallbackCashAmount,
  };
};

function EmployeeTag({
  label,
  name,
  employeeId,
}: {
  label: string;
  name?: string | null;
  employeeId?: number | null;
}) {
  if (!name && !employeeId) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-blue-100 bg-blue-50/80 px-2 py-0.5 text-[10px] text-blue-700">
      <span className="text-blue-500">{label}:</span>
      <span className="font-medium">{name || `#${employeeId}`}</span>
    </span>
  );
}

function DetailMetaRow({
  label,
  value,
  valueClassName,
}: {
  label: string;
  value: React.ReactNode;
  valueClassName?: string;
}) {
  return (
    <div className="grid grid-cols-[56px_minmax(0,1fr)] items-start gap-2 text-[12px] leading-4">
      <span className="text-muted-foreground">{label}</span>
      <span
        className={cn(
          "min-w-0 flex-1 font-medium text-slate-800",
          valueClassName,
        )}
      >
        {value}
      </span>
    </div>
  );
}

function AuditTimelineRow({
  label,
  actor,
  time,
  icon: _Icon,
  tone = "default",
}: {
  label: string;
  actor?: string | null;
  time?: string | null;
  icon: React.ElementType;
  tone?: "default" | "success" | "warning";
}) {
  const toneClassName =
    tone === "success"
      ? {
        row: "text-slate-800",
        timeBadge: "text-emerald-700",
      }
      : tone === "warning"
        ? {
          row: "text-slate-800",
          timeBadge: "text-amber-700",
        }
        : {
          row: "text-slate-800",
          timeBadge: "text-slate-600",
        };

  return (
    <div
      className={cn(
        "grid grid-cols-[72px_minmax(0,1fr)_auto] items-start gap-2 text-[12px] leading-4",
        toneClassName.row,
      )}
    >
      <span className="text-muted-foreground">{label}</span>
      <span className="min-w-0 truncate font-medium">{actor || "-"}</span>
      <span
        className={cn(
          "shrink-0 whitespace-nowrap text-[11px] font-medium tabular-nums",
          toneClassName.timeBadge,
        )}
      >
        {time || "-"}
      </span>
    </div>
  );
}

function PaymentInfoRow({
  label,
  value,
  valueClassName,
  className,
}: {
  label: string;
  value: React.ReactNode;
  valueClassName?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid min-w-0 grid-cols-[102px_minmax(0,1fr)] items-start gap-2 text-[12px] leading-4",
        className,
      )}
    >
      <span className="text-muted-foreground">{label}</span>
      <span
        className={cn(
          "min-w-0 font-medium text-slate-800",
          valueClassName,
        )}
      >
        {value}
      </span>
    </div>
  );
}

export default function OrderDetailPanel({
  order,
  onClose,
  selectedPaymentContext = null,
}: OrderDetailPanelProps) {
  const router = useRouter();
  const { data, isLoading } = useGetOrderDetail(order.order_id || order.id);
  const orderDetails = data?.items;
  const { data: debtRemainingData } = useGetDebtRemaining(
    orderDetails?.id ?? order.order_id ?? order.id,
  );
  const customerId = orderDetails?.customer_id ?? order.customer_id;
  const { data: customer } = useCustomer(customerId);
  const { mutateAsync: completeOrder, isPending: isCompletingOrder } =
    useCompleteOrder();
  const [isDebtModalOpen, setIsDebtModalOpen] = useState(false);
  const [isPaymentHistoryOpen, setIsPaymentHistoryOpen] = useState(false);
  const [isAdjustmentHistoryOpen, setIsAdjustmentHistoryOpen] = useState(false);

  const debtRemainingFromApi =
    typeof debtRemainingData?.items?.debt_remaining === "number"
      ? debtRemainingData.items.debt_remaining
      : null;

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("vi-VN").format(amount) + " ₫";

  const formatLineDiscountPercent = (discountValue: number, lineTotal: number) => {
    if (!(discountValue > 0) || !(lineTotal > 0)) return null;

    const rawPercent = (discountValue / lineTotal) * 100;
    if (!Number.isFinite(rawPercent) || rawPercent <= 0) return null;

    const roundedPercent =
      Math.abs(rawPercent - Math.round(rawPercent)) < 0.01
        ? Math.round(rawPercent).toString()
        : rawPercent.toFixed(1).replace(/\.0$/, "");

    return `${roundedPercent}%`;
  };

  const formatAddress = () => {
    if (!customer) return null;
    const parts = [
      customer.address_line,
      customer.ward,
      customer.district,
      customer.city,
    ]
      .map((p) => (p ?? "").trim())
      .filter(Boolean);
    return parts.length ? parts.join(", ") : null;
  };

  const getStatusBadge = (status: number) => {
    const configs: Record<
      number,
      { bg: string; text: string; icon: React.ElementType; label: string }
    > = {
      [OrderStatus.Completed]: {
        bg: "bg-emerald-100",
        text: "text-emerald-700",
        icon: CheckCircle,
        label: "Hoàn thành",
      },
      [OrderStatus.Processing]: {
        bg: "bg-amber-100",
        text: "text-amber-700",
        icon: Clock,
        label: "Đang thực hiện",
      },
      [OrderStatus.Canceled]: {
        bg: "bg-red-100",
        text: "text-red-700",
        icon: X,
        label: "Đã hủy",
      },
      [OrderStatus.Pending]: {
        bg: "bg-blue-100",
        text: "text-blue-700",
        icon: DollarSign,
        label: "Chưa thanh toán đủ",
      },
    };
    const config = configs[status];
    if (!config) return <Badge variant="secondary">{status}</Badge>;
    const Icon = config.icon;
    return (
      <Badge
        className={cn(
          config.bg,
          config.text,
          "hover:" + config.bg,
          "border-transparent",
        )}
      >
        <Icon className="w-3 h-3 mr-1" />
        {config.label}
      </Badge>
    );
  };

  const lineDiscountTotal = orderDetails?.line_discount_total ?? 0;
  const orderDiscountTotal = orderDetails?.order_discount_total ?? 0;
  const orderDiscountPercent =
    (orderDetails as any)?.order_discount_percent ??
    (orderDetails as any)?.order_discount_rate ??
    null;
  const couponDiscountTotal = orderDetails?.coupon_discount_total ?? 0;
  const orderItems = orderDetails?.services?.length
    ? orderDetails.services
    : ((orderDetails as any)?.items ??
      (orderDetails as any)?.data?.items ??
      []);
  const voucherInfor =
    orderDetails?.voucher_infor ??
    (orderDetails as any)?.items?.voucher_infor ??
    (orderDetails as any)?.data?.voucher_infor ??
    null;

  const formatEmployeeList = (names: string[]) => {
    const list = names.map((name) => name.trim()).filter(Boolean);
    if (!list.length) return "";
    return list.join(", ");
  };

  const resolveUsageCount = (
    entry: any,
    usageItems: Array<{ qty?: number }>,
  ) => {
    const candidates = [
      entry?.used_qty,
      entry?.used_times,
      entry?.qty,
      entry?.quantity,
      entry?.total_used,
      entry?.used_count,
    ];
    const direct = candidates.find((value) => typeof value === "number");
    if (typeof direct === "number") return direct;
    return usageItems.reduce(
      (sum: number, item: any) => sum + (item.qty || 0),
      0,
    );
  };

  const pickNumber = (values: Array<any>) => {
    const found = values.find((v) => typeof v === "number");
    return typeof found === "number" ? found : null;
  };

  const comboUsage = (voucherInfor?.combo ?? []).map((entry: any) => {
    const name =
      entry.voucher_name ||
      (entry.customer_voucher_id
        ? `Thẻ combo #${entry.customer_voucher_id}`
        : "Thẻ combo");
    const usageItems = (entry.usage_items ?? [])
      .map((item: any) => {
        const service = item.service_name || item.service_id;
        if (!service) return null;
        const staffList = Array.isArray(item.service_employee_names)
          ? item.service_employee_names
            .map((name: string) => name.trim())
            .filter(Boolean)
          : [];
        const staffNames = formatEmployeeList(staffList);
        const remainingQuantity = pickNumber([
          item.remaining_quantity,
          item.remainingQuantity,
          item.remain_quantity,
          item.remaining,
        ]);
        const initialQuantity = pickNumber([
          item.initial_quantity,
          item.initialQuantity,
          item.total_quantity,
          item.totalQuantity,
          item.number_uses,
          item.numberUses,
          item.qty_total,
          item.qtyTotal,
        ]);
        return {
          service:
            typeof service === "number" ? `#${service}` : String(service),
          staffNames,
          staffList,
          remainingQuantity,
          initialQuantity,
          qty: typeof item.qty === "number" ? item.qty : 1,
        };
      })
      .filter(Boolean);
    const totalUsed = resolveUsageCount(entry, usageItems);
    const normalizedUsageEntry = {
      ...entry,
      used_uses: totalUsed,
    };
    const remainingUses = getVoucherRemainingUses(normalizedUsageEntry);
    const initialUses = getVoucherInitialUses(normalizedUsageEntry);
    const staffLabel = formatEmployeeList(
      Array.from(
        new Set(usageItems.flatMap((item: any) => item.staffList || [])),
      ),
    );
    return { name, usageItems, totalUsed, staffLabel, remainingUses, initialUses };
  });

  const timesUsage = (voucherInfor?.times ?? []).map((entry: any) => {
    const name =
      entry.voucher_name ||
      (entry.customer_voucher_id
        ? `Thẻ lượt #${entry.customer_voucher_id}`
        : "Thẻ lượt");
    const usageItems = (entry.usage_items ?? [])
      .map((item: any) => {
        const service =
          item.service_name ||
          (Number.isFinite(item.service_id) ? item.service_id : null);
        const staffList = Array.isArray(item.service_employee_names)
          ? item.service_employee_names
            .map((name: string) => name.trim())
            .filter(Boolean)
          : [];
        const staffNames = formatEmployeeList(staffList);
        return {
          service:
            service !== 0
              ? typeof service === "number"
                ? `#${service}`
                : String(service)
              : "",
          staffNames,
          staffList,
          qty: item.qty ?? 0,
        };
      })
      .filter(Boolean);
    const totalUsed = usageItems.reduce(
      (sum: number, item: any) => sum + (item.qty || 0),
      0,
    );
    const normalizedUsageEntry = {
      ...entry,
      used_uses: totalUsed,
    };
    const remainingUses = getVoucherRemainingUses(normalizedUsageEntry);
    const initialUses = getVoucherInitialUses(normalizedUsageEntry);
    const staffLabel = formatEmployeeList(
      Array.from(
        new Set(usageItems.flatMap((item: any) => item.staffList || [])),
      ),
    );
    return { name, usageItems, totalUsed, staffLabel, remainingUses, initialUses };
  });

  const voucherMoneyAppliedRaw =
    (orderDetails as any)?.voucher_money_applied ??
    (orderDetails as any)?.items?.voucher_money_applied ??
    (orderDetails as any)?.data?.voucher_money_applied ??
    [];
  const voucherMoneyApplied = Array.isArray(voucherMoneyAppliedRaw)
    ? voucherMoneyAppliedRaw
    : [];
  const moneyVoucherMeta = new Map(
    (voucherInfor?.money ?? [])
      .map((entry: any) => [entry.customer_voucher_id, entry] as const)
      .filter(
        (
          pair: readonly [number | null | undefined, any],
        ): pair is readonly [number, any] => typeof pair[0] === "number",
      ),
  );
  const getMoneyVoucherRemaining = (entry: any) => {
    const meta = moneyVoucherMeta.get(entry.customer_voucher_id) || entry;
    const candidates = [
      meta?.remaining_balance,
      meta?.balance_remaining,
      meta?.remaining_amount,
      meta?.remain_amount,
      meta?.balance,
      meta?.remaining,
    ];
    const value = candidates.find((v) => typeof v === "number");
    return typeof value === "number" ? value : null;
  };

  const getMoneyVoucherInitial = (entry: any) => {
    const meta = moneyVoucherMeta.get(entry.customer_voucher_id) || entry;
    const used = typeof entry.amount === "number" ? entry.amount : null;
    const remaining = getMoneyVoucherRemaining(entry);
    const candidates = [
      meta?.initial_balance,
      meta?.balance_initial,
      meta?.initial_amount,
      meta?.amount_initial,
      meta?.amount_total,
      meta?.total_amount,
      meta?.price,
      meta?.amount,
    ];
    let value = candidates.find((v) => typeof v === "number") ?? null;
    if (value === null && remaining !== null && used !== null) {
      value = remaining + used;
    }
    return typeof value === "number" ? value : null;
  };
  const customerName =
    orderDetails?.full_name || order.full_name || customer?.full_name || "-";
  const customerPhone =
    orderDetails?.phone_number ||
    order.phone_number ||
    customer?.phone_number ||
    "-";
  const customerAddress = formatAddress();
  const currentOrderId = order.order_id || orderDetails?.id || order.id;
  const currentOrderRowVersion =
    orderDetails?.row_version || orderDetails?.rowVersion;
  const orderStatus = orderDetails?.status ?? order.status;
  const adjustmentCount = Number((orderDetails as any)?.adjustment_count ?? 0);
  const isCompletedOrder = orderStatus === OrderStatus.Completed;
  const baseCanEditOrder = orderStatus !== OrderStatus.Canceled;
  const branchId = orderDetails?.branch_id ?? order.branch_id;
  const shouldUseAdjustmentApproval =
    ORDER_ADJUSTMENT_APPROVAL_ENABLED && isCompletedOrder;
  const editOrderButtonLabel = shouldUseAdjustmentApproval
    ? "Điều chỉnh đơn hàng"
    : "Chỉnh sửa đơn hàng";

  const handleEditOrder = () => {
    if (!currentOrderId) return;
    router.push(`/orders/${currentOrderId}/edit`);
    onClose();
  };

  const handleContinuePaymentInCashier = () => {
    if (!currentOrderId) return;
    router.push(`/cashier?order_id=${currentOrderId}`);
    onClose();
  };

  const paymentBreakdownSnapshot = useMemo(() => {
    const raw =
      (orderDetails as any)?.payment_breakdown_snapshot ??
      (orderDetails as any)?.paymentBreakdownSnapshot ??
      null;
    if (!raw) return [];
    if (Array.isArray(raw)) return raw;
    if (typeof raw === "string") {
      try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return [];
  }, [orderDetails]);

  const paymentInfoList = useMemo(() => {
    const primary =
      (orderDetails as any)?.payment_info ??
      (orderDetails as any)?.paymentInfo ??
      [];
    if (Array.isArray(primary) && primary.length) return primary;
    const fallback =
      (orderDetails as any)?.payments ??
      (orderDetails as any)?.payment_infor?.additional_payments ??
      (orderDetails as any)?.payment_infor?.payments ??
      (orderDetails as any)?.additional_payments ??
      [];
    return Array.isArray(fallback) ? fallback : [];
  }, [orderDetails]);

  const settledPaymentInfoList = useMemo(() => {
    if (!paymentInfoList.length) return [];
    return paymentInfoList
      .filter((payment: any) => {
        const amount = getPaymentAmount(payment);
        if (!(amount > 0)) return false;
        return isSettledPaymentStatus(getPaymentStatusValue(payment));
      })
      .sort(
        (a, b) =>
          getPaymentSortTimestamp(getPaymentCreatedDateValue(a)) -
          getPaymentSortTimestamp(getPaymentCreatedDateValue(b)),
      );
  }, [paymentInfoList]);

  const persistedPaidTotal = Math.max(
    0,
    Number(orderDetails?.paid_total ?? order.paid_total ?? 0),
  );
  const hasRecordedPayment =
    persistedPaidTotal > 0 || settledPaymentInfoList.length > 0;
  const shouldContinuePaymentInCashier =
    baseCanEditOrder &&
    Boolean(currentOrderId) &&
    orderStatus === OrderStatus.Processing &&
    !hasRecordedPayment;
  const canEditOrder = baseCanEditOrder && !shouldContinuePaymentInCashier;

  const moneyVoucherAmount = useMemo(
    () =>
      voucherMoneyApplied.reduce(
        (sum: number, entry: any) => sum + (Number(entry?.amount) || 0),
        0,
      ),
    [voucherMoneyApplied],
  );

  const paymentMethodsList = useMemo(() => {
    const settledLabels = settledPaymentInfoList
      .map((payment: any) => resolvePaymentMethodLabel(payment))
      .filter(Boolean);

    if (settledLabels.length) {
      return Array.from(new Set(settledLabels));
    }

    const fallbackLabels: string[] = [];
    const fallbackMethod =
      (orderDetails as any)?.payment_method ??
      (orderDetails as any)?.payment_infor?.method ??
      (orderDetails as any)?.paymentMethod;
    const fallbackAmount = orderDetails?.paid_total ?? order.paid_total ?? 0;

    if (fallbackAmount > 0) {
      if (typeof fallbackMethod === "number") {
        fallbackLabels.push(
          PaymentMethodLabel[fallbackMethod as PaymentMethod] || "Khác",
        );
      } else if (typeof fallbackMethod === "string" && fallbackMethod.trim()) {
        fallbackLabels.push(fallbackMethod);
      }
    }

    if (moneyVoucherAmount > 0) {
      fallbackLabels.push("Thẻ tiền");
    }

    const labels = fallbackLabels.filter(Boolean);
    return Array.from(new Set(labels));
  }, [moneyVoucherAmount, order.paid_total, orderDetails, settledPaymentInfoList]);

  const paymentInfoBreakdown = useMemo(() => {
    if (!settledPaymentInfoList.length) return [];
    const grouped = new Map<string, number>();
    settledPaymentInfoList.forEach((payment: any) => {
      const label = resolvePaymentMethodLabel(payment);
      const amount = getPaymentAmount(payment);
      grouped.set(label, (grouped.get(label) || 0) + amount);
    });
    return Array.from(grouped.entries()).map(([label, amount]) => ({
      label,
      amount,
    }));
  }, [settledPaymentInfoList]);

  const paymentBreakdown = useMemo(() => {
    const normalized: Array<{ method?: number; amount: number }> = [];
    const hasExplicitPayments = settledPaymentInfoList.length > 0;

    if (hasExplicitPayments) {
      settledPaymentInfoList.forEach((payment: any) => {
        const method = getPaymentMethodValue(payment);
        const amount = getPaymentAmount(payment);
        if (amount > 0) {
          normalized.push({
            method: typeof method === "number" ? method : undefined,
            amount,
          });
        }
      });
    }

    const fallbackMethod =
      (orderDetails as any)?.payment_method ??
      (orderDetails as any)?.payment_infor?.method ??
      (orderDetails as any)?.paymentMethod;
    const fallbackAmount = orderDetails?.paid_total ?? order.paid_total ?? 0;

    if (!hasExplicitPayments && fallbackAmount > 0) {
      const remainingAmount = Math.max(fallbackAmount - moneyVoucherAmount, 0);
      if (remainingAmount > 0) {
        normalized.push({
          method:
            typeof fallbackMethod === "number" ? fallbackMethod : undefined,
          amount: remainingAmount,
        });
      }
    }

    if (!hasExplicitPayments && moneyVoucherAmount > 0) {
      normalized.push({
        method: PaymentMethod.DigitalWallet,
        amount: moneyVoucherAmount,
      });
    }

    const grouped = new Map<string, number>();
    normalized.forEach((entry) => {
      const label =
        entry.method === PaymentMethod.DigitalWallet && moneyVoucherAmount > 0
          ? "Thẻ tiền"
          : typeof entry.method === "number" &&
            PaymentMethodLabel[entry.method as PaymentMethod]
            ? PaymentMethodLabel[entry.method as PaymentMethod]
            : "Khác";
      grouped.set(label, (grouped.get(label) || 0) + entry.amount);
    });
    return Array.from(grouped.entries()).map(([label, amount]) => ({
      label,
      amount,
    }));
  }, [
    moneyVoucherAmount,
    order.paid_total,
    orderDetails,
    settledPaymentInfoList,
  ]);
  const settledPaymentAmounts = useMemo(() => {
    if (settledPaymentInfoList.length) {
      return settledPaymentInfoList.reduce(
        (summary, payment: any) => {
          const amounts = summarizeSettledPaymentAmounts(payment);
          return {
            total: summary.total + amounts.total,
            cash: summary.cash + amounts.cash,
          };
        },
        { total: 0, cash: 0 },
      );
    }

    return paymentBreakdown.reduce(
      (summary, entry) => ({
        total: summary.total + entry.amount,
        cash:
          summary.cash +
          (isCashPaymentMethod(entry.label) ? entry.amount : 0),
      }),
      { total: 0, cash: 0 },
    );
  }, [paymentBreakdown, settledPaymentInfoList]);
  const paymentBreakdownDisplay = paymentInfoBreakdown.length
    ? paymentInfoBreakdown
    : paymentBreakdown;
  const latestSettledPaymentCreatedAt = useMemo(() => {
    const paymentDates = settledPaymentInfoList
      .map((payment: any) => getPaymentCreatedDateValue(payment))
      .filter((value): value is string => {
        if (!value) return false;
        return Number.isFinite(new Date(value).getTime());
      })
      .sort(
        (left, right) =>
          getPaymentSortTimestamp(left) - getPaymentSortTimestamp(right),
      );

    return paymentDates.length > 0
      ? paymentDates[paymentDates.length - 1]
      : null;
  }, [settledPaymentInfoList]);

  const amountDue = Math.max(
    0,
    orderDetails?.grand_total ?? order.grand_total ?? 0,
  );
  const subtotalAmount = Math.max(
    0,
    (orderDetails as any)?.subtotal ?? (order as any)?.subtotal ?? 0,
  );
  const paidRaw = orderDetails?.paid_total ?? order.paid_total ?? 0;
  const hasPaymentRows = settledPaymentAmounts.total > 0;
  const paidByCustomer = hasPaymentRows
    ? settledPaymentAmounts.total
    : paidRaw;
  const cashPaidByCustomer = hasPaymentRows ? settledPaymentAmounts.cash : 0;
  const nonCashPaidByCustomer = Math.max(
    paidByCustomer - cashPaidByCustomer,
    0,
  );
  const paidSettled = Math.min(paidByCustomer, amountDue);
  const changeAmount = hasPaymentRows
    ? calculateCashChange({
      amountDue,
      cashPaid: cashPaidByCustomer,
      nonCashPaid: nonCashPaidByCustomer,
    })
    : Math.max(0, paidByCustomer - amountDue);
  const calculatedDebtRemaining = Math.max(0, amountDue - paidSettled);
  const debtRemaining =
    debtRemainingFromApi !== null &&
      Math.abs(debtRemainingFromApi - calculatedDebtRemaining) <= 1
      ? debtRemainingFromApi
      : calculatedDebtRemaining;
  const hasOutstandingDebt = debtRemaining > 0;
  const canPayDebt =
    canEditOrder && Boolean(currentOrderId) && hasOutstandingDebt;
  const canCompleteDebt =
    canEditOrder &&
    Boolean(currentOrderId) &&
    !hasOutstandingDebt &&
    orderStatus === OrderStatus.Pending;
  const debtMarkerEntry = useMemo(() => {
    const debtMarker = paymentInfoList
      .filter((payment: any) => isDebtMarkerCandidate(payment))
      .sort(
        (a, b) =>
          getPaymentSortTimestamp(getPaymentCreatedDateValue(a)) -
          getPaymentSortTimestamp(getPaymentCreatedDateValue(b)),
      )[0];

    if (!debtMarker) return null;

    return {
      id: debtMarker?.id ?? `debt-marker-${getPaymentCreatedDateValue(debtMarker)}`,
      kind: "debt" as const,
      label: "Ghi nhận nợ",
      amount: 0,
      createdDate: getPaymentCreatedDateValue(debtMarker),
      transferAt: debtMarker?.transfer_at ?? debtMarker?.transferAt ?? "",
      refCode: debtMarker?.ref_code ?? debtMarker?.reference_code ?? "",
      methodLabel: resolvePaymentMethodLabel(debtMarker),
      receiverBankName: "",
      receiverAccountNumber: "",
      receiverAccountName: "",
      note: `Khởi tạo công nợ ${formatCurrency(getPaymentAmount(debtMarker))}`,
    };
  }, [paymentInfoList]);

  const paymentHistoryGroups = useMemo(() => {
    const orderedPayments = [...settledPaymentInfoList].sort(
      (a, b) =>
        getPaymentSortTimestamp(getPaymentCreatedDateValue(a)) -
        getPaymentSortTimestamp(getPaymentCreatedDateValue(b)),
    );
    const groups = new Map<
      string,
      {
        id: string;
        kind: "payment";
        label: string;
        createdDate: string;
        totalAmount: number;
        items: Array<{
          id: string | number;
          label: string;
          amount: number;
          createdDate: string;
          transferAt: string;
          refCode: string;
          receiverBankName: string;
          receiverAccountNumber: string;
          receiverAccountName: string;
        }>;
      }
    >();
    const orderedGroupKeys: string[] = [];

    orderedPayments.forEach((payment: any, index: number) => {
      const repaymentSnapshot = getDebtRepaymentSnapshot(payment);
      const groupKey = repaymentSnapshot?.batchId
        ? `debt-batch:${repaymentSnapshot.batchId}`
        : `payment:${payment.id ?? `${resolvePaymentMethodLabel(payment)}-${index}`}`;
      const paymentAmount = getPaymentAmount(payment);
      const createdDate = getPaymentCreatedDateValue(payment);
      const existingGroup = groups.get(groupKey);

      if (!existingGroup) {
        groups.set(groupKey, {
          id: groupKey,
          kind: "payment",
          label: repaymentSnapshot?.batchMethodCount && repaymentSnapshot.batchMethodCount > 1
            ? "Lần trả nhiều hình thức"
            : "Lần trả tiền",
          createdDate,
          totalAmount: 0,
          items: [],
        });
        orderedGroupKeys.push(groupKey);
      }

      const targetGroup = groups.get(groupKey)!;
      targetGroup.items.push({
        id: payment.id ?? `${resolvePaymentMethodLabel(payment)}-${index}`,
        label: resolvePaymentMethodLabel(payment),
        amount: paymentAmount,
        createdDate,
        transferAt: payment.transfer_at ?? payment.transferAt ?? "",
        refCode: payment.ref_code ?? payment.reference_code ?? "",
        receiverBankName:
          payment.receiver_bank_name ?? payment.receiverBankName ?? "",
        receiverAccountNumber:
          payment.receiver_account_number ?? payment.receiverAccountNumber ?? "",
        receiverAccountName:
          payment.receiver_account_name ?? payment.receiverAccountName ?? "",
      });
      targetGroup.totalAmount += paymentAmount;
      if (
        getPaymentSortTimestamp(createdDate) <
        getPaymentSortTimestamp(targetGroup.createdDate)
      ) {
        targetGroup.createdDate = createdDate;
      }
    });

    const groupedEntries = orderedGroupKeys
      .map((groupKey, index) => {
        const group = groups.get(groupKey)!;
        return {
          ...group,
          sequenceLabel: `Lần trả ${index + 1}`,
        };
      })
      .sort(
        (a, b) =>
          getPaymentSortTimestamp(a.createdDate) -
          getPaymentSortTimestamp(b.createdDate),
      );

    if (!debtMarkerEntry) {
      return groupedEntries;
    }

    return [
      {
        id: debtMarkerEntry.id,
        kind: "debt" as const,
        label: debtMarkerEntry.label,
        createdDate: debtMarkerEntry.createdDate,
        amount: debtMarkerEntry.amount,
        methodLabel: debtMarkerEntry.methodLabel,
        note: debtMarkerEntry.note,
        transferAt: debtMarkerEntry.transferAt,
        refCode: debtMarkerEntry.refCode,
      },
      ...groupedEntries,
    ];
  }, [debtMarkerEntry, settledPaymentInfoList]);

  const {
    data: branchesData,
    fetchNextPage: fetchNextBranches,
    hasNextPage: hasNextBranches,
    isFetchingNextPage: isFetchingBranches,
  } = useGetBranchList({ page_size: 50 });
  const branches =
    ((branchesData as any)?.pages ?? []).flatMap((page: any) => page.items ?? []) as Array<{
      id: number;
      branch_name: string;
    }>;
  const branchNameById = useMemo(
    () => new Map(branches.map((branch) => [branch.id, branch.branch_name])),
    [branches],
  );
  useEffect(() => {
    if (hasNextBranches && !isFetchingBranches) fetchNextBranches();
  }, [fetchNextBranches, hasNextBranches, isFetchingBranches]);
  const branchName =
    (orderDetails as any)?.branch_name ||
    (order as any)?.branch_name ||
    (typeof branchId === "number" ? branchNameById.get(branchId) : undefined) ||
    null;

  const itemNotes = orderItems
    .filter((item: any) => item.note && item.note.trim())
    .map((item: any) => ({
      name: item.name_snapshot || item.name || `#${item.id}`,
      note: item.note,
    }));
  const hasAnyNotes =
    orderDetails?.note ||
    (orderDetails as any)?.completion_note ||
    itemNotes.length > 0;
  const createdAtLabel = getDateTime(
    orderDetails?.created_date || order.created_date,
    "datetime",
  );
  const updatedAtLabel = getDateTime(
    orderDetails?.updated_date || order.updated_date,
    "datetime",
  );
  const createdByLabel =
    (orderDetails as any)?.createdByName ??
    orderDetails?.created_by_name ??
    orderDetails?.created_by ??
    order.created_by_name ??
    order.created_by ??
    "-";
  const updatedByLabel =
    (orderDetails as any)?.updatedByName ??
    (orderDetails as any)?.updated_by_name ??
    orderDetails?.updated_by ??
    (order as any)?.updated_by_name ??
    (order as any)?.updated_by ??
    createdByLabel;
  const completedAtRaw =
    (orderDetails as any)?.completed_date ??
    (orderDetails as any)?.completedDate ??
    (orderDetails as any)?.completion_date ??
    (orderDetails as any)?.completionDate ??
    (orderStatus === OrderStatus.Completed ? latestSettledPaymentCreatedAt : null) ??
    (orderStatus === OrderStatus.Completed
      ? orderDetails?.updated_date || order.updated_date
      : null);
  const completedAtLabel = completedAtRaw
    ? getDateTime(completedAtRaw, "datetime")
    : null;
  const selectedPaymentTimeLabel =
    selectedPaymentContext?.paymentDate &&
      Number.isFinite(new Date(selectedPaymentContext.paymentDate).getTime())
      ? getDateTime(selectedPaymentContext.paymentDate, "datetime")
      : null;
  const selectedPaymentLabel = selectedPaymentContext?.isDebtRepayment
    ? "Lần trả nợ đã chọn"
    : "Lần thanh toán đã chọn";
  const selectedPaymentMeta = [
    selectedPaymentContext?.methodLabel,
    selectedPaymentContext?.amount && selectedPaymentContext.amount > 0
      ? formatCurrency(selectedPaymentContext.amount)
      : null,
  ]
    .filter(Boolean)
    .join(" • ");
  const timelineBadges = [
    { id: "created", label: "Tạo đơn", value: createdAtLabel },
    { id: "updated", label: "Sửa đơn", value: updatedAtLabel },
    { id: "completed", label: "Hoàn thành", value: completedAtLabel },
    selectedPaymentTimeLabel
      ? {
        id: "selected-payment",
        label: selectedPaymentLabel,
        value: selectedPaymentTimeLabel,
      }
      : null,
  ].filter(
    (
      entry,
    ): entry is {
      id: string;
      label: string;
      value: string;
    } => Boolean(entry?.value),
  );
  const selectedPaymentId = selectedPaymentContext?.paymentId;
  const matchesSelectedPayment = (paymentId?: string | number | null) =>
    selectedPaymentId != null &&
    paymentId != null &&
    String(paymentId) === String(selectedPaymentId);
  const completedByLabel =
    (orderDetails as any)?.completed_by_name ??
    (orderDetails as any)?.completedByName ??
    (orderDetails as any)?.completion_by_name ??
    (orderDetails as any)?.completionByName ??
    (orderDetails as any)?.completed_by ??
    (orderDetails as any)?.completedBy ??
    (orderDetails as any)?.completion_by ??
    (orderDetails as any)?.completionBy ??
    (orderStatus === OrderStatus.Completed ? updatedByLabel : null);
  const orderAuditEvents = [
    {
      id: "created",
      label: "Người lập đơn",
      actor: createdByLabel,
      time: createdAtLabel,
      icon: UserCheck,
      tone: "default" as const,
    },
    {
      id: "updated",
      label: "Người sửa đơn gần nhất",
      actor: updatedByLabel,
      time: updatedAtLabel,
      icon: Pencil,
      tone: "warning" as const,
    },
    {
      id: "completed",
      label: "Người hoàn thành đơn",
      actor: completedByLabel,
      time: completedAtLabel,
      icon: CheckCircle,
      tone: orderStatus === OrderStatus.Completed ? ("success" as const) : ("default" as const),
    },
  ];

  const getServiceEmployeesLabel = (item: any) => {
    if (
      Array.isArray(item.service_employee_names) &&
      item.service_employee_names.length
    )
      return formatEmployeeList(item.service_employee_names);
    if (
      typeof item.service_employee_name === "string" &&
      item.service_employee_name.trim()
    )
      return item.service_employee_name.trim();
    if (
      Array.isArray(item.employee_assignments) &&
      item.employee_assignments.length
    )
      return formatEmployeeList(
        item.employee_assignments
          .map((a: any) => a?.employee?.full_name)
          .filter(Boolean),
      );
    if (
      Array.isArray(item.service_employee_ids) &&
      item.service_employee_ids.length
    )
      return formatEmployeeList(item.service_employee_ids.map((id: number) => `#${id}`));
    if (typeof item.service_employee_id === "number")
      return `#${item.service_employee_id}`;
    return "";
  };

  const getTextValue = (...values: Array<unknown>) => {
    for (const value of values) {
      if (typeof value === "string" && value.trim()) {
        return value.trim();
      }
    }
    return "";
  };

  const buildRoleDetails = (source: any) => {
    const serviceEmployees = getServiceEmployeesLabel(source);
    const consultantName = getTextValue(
      source?.consultant_name,
      source?.consultantName,
    );
    const salesName = getTextValue(source?.sales_name, source?.salesName);
    const referrerName = getTextValue(
      source?.referrer_name,
      source?.referrerName,
    );

    return [
      consultantName ? { label: "Tư vấn", value: consultantName } : null,
      salesName ? { label: "Bán", value: salesName } : null,
      serviceEmployees ? { label: "Phục vụ", value: serviceEmployees } : null,
      referrerName ? { label: "Giới thiệu", value: referrerName } : null,
    ].filter(
      (
        role,
      ): role is {
        label: string;
        value: string;
      } => Boolean(role),
    );
  };

  const formatUsageProgress = (used: number, total?: number | null) => {
    if (typeof total === "number" && total > 0) {
      return `${used}/${total}`;
    }
    return String(used);
  };

  const voucherUsageRows = [
    ...comboUsage.flatMap((entry: any, entryIndex: number) => {
      if (entry.usageItems.length === 0) {
        return [
          {
            id: `combo-${entryIndex}-summary`,
            title: entry.name,
            subtitle: "Ghi nhận sử dụng thẻ combo",
            badge: "Thẻ combo",
            quantityLabel: formatUsageProgress(entry.totalUsed, entry.initialUses),
            amountLabel: "Theo thẻ",
            totalAmount: 0,
            roles: entry.staffLabel
              ? [{ label: "Phục vụ", value: entry.staffLabel }]
              : [],
          },
        ];
      }

      return entry.usageItems.map((usageItem: any, usageIndex: number) => ({
        id: `combo-${entryIndex}-${usageIndex}-${usageItem.service}`,
        title: usageItem.service || entry.name,
        subtitle: entry.name,
        badge: "Thẻ combo",
        quantityLabel: formatUsageProgress(
          usageItem.qty || 0,
          usageItem.initialQuantity,
        ),
        amountLabel: "Theo thẻ",
        totalAmount: 0,
        roles: usageItem.staffNames
          ? [{ label: "Phục vụ", value: usageItem.staffNames }]
          : [],
      }));
    }),
    ...timesUsage.flatMap((entry: any, entryIndex: number) => {
      if (entry.usageItems.length === 0) {
        return [
          {
            id: `times-${entryIndex}-summary`,
            title: entry.name,
            subtitle: "Ghi nhận sử dụng thẻ dịch vụ",
            badge: "Thẻ dịch vụ",
            quantityLabel: formatUsageProgress(entry.totalUsed, entry.initialUses),
            amountLabel: "Theo thẻ",
            totalAmount: 0,
            roles: entry.staffLabel
              ? [{ label: "Phục vụ", value: entry.staffLabel }]
              : [],
          },
        ];
      }

      return entry.usageItems.map((usageItem: any, usageIndex: number) => ({
        id: `times-${entryIndex}-${usageIndex}-${usageItem.service || entry.name}`,
        title: usageItem.service || entry.name,
        subtitle: entry.name,
        badge: "Thẻ dịch vụ",
        quantityLabel: formatUsageProgress(
          usageItem.qty || 0,
          entry.initialUses,
        ),
        amountLabel: "Theo thẻ",
        totalAmount: 0,
        roles: usageItem.staffNames
          ? [{ label: "Phục vụ", value: usageItem.staffNames }]
          : [],
      }));
    }),
  ];

  const voucherUsageIdentitySet = new Set(
    voucherUsageRows.flatMap((usageRow) =>
      [usageRow.title, usageRow.subtitle]
        .map((value) => value.trim().toLowerCase())
        .filter(Boolean),
    ),
  );
  const displayOrderItems = orderItems.filter((item: any) => {
    if (!voucherUsageIdentitySet.size) return true;

    const unitPrice = Number(item?.unit_price ?? item?.price ?? 0);
    if (unitPrice > 0) return true;

    const itemType = item?.type ?? item?.item_type ?? item?.order_item_type;
    const normalizedType =
      typeof itemType === "string" ? itemType.toLowerCase() : "";
    const looksLikeVoucherUsage =
      itemType === OrderItemType.Voucher ||
      normalizedType.includes("voucher") ||
      normalizedType.includes("card");

    if (!looksLikeVoucherUsage && unitPrice !== 0) return true;

    const itemIdentities = [
      item?.name_snapshot,
      item?.name,
      item?.code_snapshot,
      item?.code,
    ]
      .map((value) =>
        typeof value === "string" ? value.trim().toLowerCase() : "",
      )
      .filter(Boolean);

    return !itemIdentities.some((value) => voucherUsageIdentitySet.has(value));
  });

  const hasCardUsage =
    voucherMoneyApplied.length > 0 ||
    comboUsage.length > 0 ||
    timesUsage.length > 0;
  const hasSupplementarySections = hasAnyNotes;
  const shouldClampOrderItems =
    displayOrderItems.length + voucherUsageRows.length > 3 || hasCardUsage;
  const paymentSummaryRows = [
    {
      label: "Tạm tính",
      value: formatCurrency(subtotalAmount),
      valueClassName: "text-[15px] font-semibold text-slate-800 leading-5",
      className: "text-[13px] leading-5",
    },
    {
      label: "Tiền phải trả",
      value: formatCurrency(amountDue),
      valueClassName: "text-[16px] font-bold text-amber-700 leading-5",
      className: "text-[13px] leading-5",
    },
    {
      label: "Đã thanh toán",
      value: formatCurrency(paidSettled),
      valueClassName: "text-emerald-700",
    },
    {
      label: "Còn nợ",
      value: formatCurrency(debtRemaining),
      valueClassName:
        debtRemaining > 0 ? "text-rose-700" : "text-emerald-700",
    },
    {
      label: "Trả lại",
      value: formatCurrency(changeAmount),
      valueClassName: "text-slate-800",
    },
  ];

  const getItemTypeLabel = (item: any) => {
    const t =
      item?.type ??
      item?.item_type ??
      item?.service_type ??
      item?.order_item_type;
    if (typeof t === "number" && OrderItemTypeLabel[t as OrderItemType])
      return OrderItemTypeLabel[t as OrderItemType];
    if (typeof t === "string") {
      const lower = t.toLowerCase();
      if (lower.includes("voucher") || lower.includes("card")) return "Thẻ";
      if (lower.includes("product")) return "Sản phẩm";
      if (lower.includes("service")) return "Dịch vụ";
    }
    return null;
  };

  const getInitials = (name?: string | null) => {
    const safe = (name ?? "").trim();
    if (!safe) return "?";
    return safe
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase();
  };

  const orderCodeRaw = orderDetails?.code || order.code || "-";
  const orderCodeLabel = String(orderCodeRaw).startsWith("#")
    ? String(orderCodeRaw)
    : `#${orderCodeRaw}`;
  const footerBranchLabel =
    branchName || (branchId ? `Chi nhánh #${branchId}` : "-");
  const customerRewardPoints =
    Number(
      (orderDetails as any)?.reward_points ??
      (orderDetails as any)?.points_earned ??
      (orderDetails as any)?.loyalty_points ??
      (customer as any)?.points ??
      0,
    ) || 0;
  const totalDiscountAmount = Math.max(
    Number(lineDiscountTotal || 0) + Number(orderDiscountTotal || 0),
    0,
  );
  const feeTotal = Number(orderDetails?.fee_total ?? 0);
  const taxTotal = Number(orderDetails?.tax_total ?? 0);
  const moneyVoucherEntries = voucherMoneyApplied
    .map((entry: any) => {
      const voucherMeta: any = moneyVoucherMeta.get(entry.customer_voucher_id);
      return {
        id: entry.customer_voucher_id,
        name:
          voucherMeta?.voucher_name ||
          entry?.voucher_name ||
          `#${entry.customer_voucher_id ?? "-"}`,
        amount: Number(entry?.amount || 0),
      };
    })
    .filter((entry) => entry.amount > 0);
  const moneyVoucherTotalDisplay = moneyVoucherEntries.reduce(
    (sum, entry) => sum + entry.amount,
    0,
  );
  const moneyVoucherLabel =
    moneyVoucherEntries.length === 0
      ? "Trừ thẻ tiền"
      : moneyVoucherEntries.length === 1
        ? `Trừ thẻ tiền (${moneyVoucherEntries[0].name})`
        : `Trừ thẻ tiền (${moneyVoucherEntries.length} thẻ)`;
  const calculatedDisplayTotal = Math.max(
    subtotalAmount -
    totalDiscountAmount -
    couponDiscountTotal -
    moneyVoucherTotalDisplay +
    feeTotal +
    taxTotal,
    0,
  );
  const displayTotalAmount =
    Math.abs(calculatedDisplayTotal - amountDue) <= 1
      ? amountDue
      : calculatedDisplayTotal;
  const isMoneyVoucherLabel = (label?: string | null) =>
    typeof label === "string" &&
    label.trim().toLowerCase().includes("thẻ tiền");
  const rawPaymentRows = paymentBreakdownDisplay.filter(
    (entry) => Number(entry?.amount || 0) > 0,
  );
  const visiblePaymentRows = rawPaymentRows.filter(
    (entry) => !isMoneyVoucherLabel(entry.label),
  );
  const visiblePaymentRowsTotal = visiblePaymentRows.reduce(
    (sum, entry) => sum + Number(entry.amount || 0),
    0,
  );
  const persistedExternalPaidTotal = Math.max(
    persistedPaidTotal - moneyVoucherTotalDisplay,
    0,
  );
  const visiblePaidByCustomer = Math.max(
    visiblePaymentRowsTotal,
    persistedExternalPaidTotal,
  );
  const configuredPaymentMethod =
    (orderDetails as any)?.payment_method ??
    (orderDetails as any)?.payment_infor?.method ??
    (orderDetails as any)?.paymentMethod;
  const configuredPaymentLabel =
    typeof configuredPaymentMethod === "number"
      ? PaymentMethodLabel[configuredPaymentMethod as PaymentMethod] || null
      : typeof configuredPaymentMethod === "string" && configuredPaymentMethod.trim()
        ? configuredPaymentMethod.trim()
        : null;
  const fallbackPaymentLabel =
    (configuredPaymentLabel &&
      !configuredPaymentLabel.toLowerCase().includes("nhiều hình thức") &&
      !configuredPaymentLabel.toLowerCase().includes("multiple")
      ? configuredPaymentLabel
      : null) ||
    paymentMethodsList.find((label) => !isMoneyVoucherLabel(label)) ||
    "Tiền mặt";
  const missingVisiblePaymentAmount = Math.max(
    visiblePaidByCustomer - visiblePaymentRowsTotal,
    0,
  );
  const displayPaymentRows =
    visiblePaymentRows.length > 0
      ? missingVisiblePaymentAmount > 0
        ? [
          ...visiblePaymentRows,
          { label: fallbackPaymentLabel, amount: missingVisiblePaymentAmount },
        ]
        : visiblePaymentRows
      : visiblePaidByCustomer > 0
        ? [{ label: fallbackPaymentLabel, amount: visiblePaidByCustomer }]
        : [];
  const normalizePaymentLabel = (label?: string | null) =>
    (label || "").trim().toLowerCase();
  const cashPaymentAmount = displayPaymentRows.reduce((sum, entry) => {
    const label = normalizePaymentLabel(entry.label);
    return label.includes("tiền mặt") ? sum + Number(entry.amount || 0) : sum;
  }, 0);
  const transferPaymentAmount = displayPaymentRows.reduce((sum, entry) => {
    const label = normalizePaymentLabel(entry.label);
    return label.includes("chuyển khoản") || label.includes("bank")
      ? sum + Number(entry.amount || 0)
      : sum;
  }, 0);
  const otherVisiblePaymentRows = displayPaymentRows.filter((entry) => {
    const label = normalizePaymentLabel(entry.label);
    return !label.includes("tiền mặt") && !label.includes("chuyển khoản") && !label.includes("bank");
  });
  const visibleDebtRemaining = Math.max(debtRemaining, 0);
  const customerAmountDue = Math.max(
    displayTotalAmount - moneyVoucherTotalDisplay - visibleDebtRemaining,
    0,
  );
  const visibleChangeAmount = Math.max(
    visiblePaidByCustomer - customerAmountDue,
    0,
  );
  const hasVatInvoice =
    Boolean((orderDetails as any)?.invoice_number) ||
    Boolean((orderDetails as any)?.invoice_code) ||
    Boolean((orderDetails as any)?.vat_invoice_code);
  const statusConfig: Record<number, { label: string; className: string }> = {
    [OrderStatus.Completed]: {
      label: "Hoàn thành",
      className: "bg-[#8aba3f] text-white",
    },
    [OrderStatus.Processing]: {
      label: "Đang thực hiện",
      className: "bg-[#e4a63d] text-white",
    },
    [OrderStatus.Canceled]: {
      label: "Đã hủy",
      className: "bg-[#e35b5b] text-white",
    },
    [OrderStatus.Pending]: {
      label: "Chưa thanh toán đủ",
      className: "bg-[#4f8fd6] text-white",
    },
  };
  const currentStatusConfig = statusConfig[orderStatus] ?? {
    label: "Không xác định",
    className: "bg-slate-500 text-white",
  };
  const orderItemGridClassName =
    "grid grid-cols-[minmax(0,1fr)_76px_104px_118px] gap-3 md:grid-cols-[minmax(0,1fr)_84px_112px_128px]";
  const orderItemMetaBadgeClassName =
    "inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-1.5 py-0 text-[9px] font-medium leading-4 text-[#667085]";
  const orderItemRoleTextClassName = "text-[10px] leading-4 text-[#5c6b7a]";

  const handleCompleteDebt = async () => {
    if (!currentOrderId || isCompletingOrder) return;

    try {
      await completeOrder({
        id: currentOrderId,
        data: {
          ...(currentOrderRowVersion
            ? { row_version: currentOrderRowVersion }
            : {}),
        },
      });
    } catch {
      // `useCompleteOrder` already handles the user-facing error toast.
    }
  };

  const footerActionButtonsClassName =
    "flex w-full max-w-full flex-wrap items-stretch justify-end gap-2";
  const footerActionButtonClassName =
    "h-8 min-w-0 max-w-full basis-[calc(50%-4px)] justify-start rounded-[3px] pl-0 pr-2 text-[11.5px] font-medium shadow-none sm:h-8.5 sm:basis-[calc(33.333%-6px)] sm:pr-2.5 sm:text-[12px] lg:h-9 lg:w-auto lg:min-w-[150px] lg:max-w-[210px] lg:flex-none lg:pr-3";
  const footerActionIconClassName =
    "mr-1.5 inline-flex h-full min-w-[34px] items-center justify-center border-r px-2 sm:mr-2 sm:min-w-[38px] sm:px-2.5 lg:mr-2.5 lg:min-w-[42px] lg:px-3";

  return (
    <Dialog open={true} onOpenChange={onClose} modal={true}>
      <DialogContent
        className="flex h-[min(96vh,940px)] !w-[min(92vw,920px)] !max-w-[min(92vw,920px)] flex-col gap-0 overflow-hidden border border-[#d4d4d4] bg-white p-0 shadow-[0_18px_50px_rgba(15,23,42,0.22)]"
        showCloseButton={false}
        onPointerDownOutside={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogHeader className="sr-only">
          <DialogTitle>
            Chi tiết đơn hàng {orderDetails?.code || order.code}
          </DialogTitle>
        </DialogHeader>

        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#d9d9d9] px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-1.5">
            <h2 className="text-[16px] font-bold leading-none text-[#555]">
              Chi tiết đơn hàng
            </h2>
            <div className="flex items-center gap-0.5 text-[#d7d7d7]">
              {Array.from({ length: 6 }).map((_, index) => (
                <Star key={index} className="h-3.5 w-3.5" />
              ))}
            </div>
            {canEditOrder && (
              <button
                type="button"
                onClick={handleEditOrder}
                className="inline-flex h-5.5 w-5.5 items-center justify-center rounded-sm text-[#6e7780] transition-colors hover:bg-slate-100 hover:text-[#2790c9]"
                aria-label={editOrderButtonLabel}
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2 text-[13px] text-[#666]">
            <span>Trạng thái:</span>
            <span
              className={cn(
                "inline-flex items-center rounded-sm px-2 py-0.5 text-[12px] font-semibold leading-none",
                currentStatusConfig.className,
              )}
            >
              {currentStatusConfig.label}
            </span>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-white">
          <div className="shrink-0 grid gap-2 border-b border-[#e4e4e4] px-4 py-2.5 md:grid-cols-[minmax(0,1fr)_auto]">
            <div className="flex min-w-0 items-start gap-3">
              <Avatar className="h-10 w-10 shrink-0 rounded-full border border-[#e6e6e6] bg-white">
                <AvatarFallback className="bg-white text-[#d0d0d0]">
                  <User className="h-4.5 w-4.5" />
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <div className="truncate text-[17px] font-semibold leading-tight text-[#42a1cf]">
                  {customerName}
                </div>
                <div className="mt-0.5 text-[13px] leading-4 text-[#666]">
                  {customerPhone}
                </div>
                <div className="mt-1.5 space-y-0.5 text-[11px] leading-4 text-[#7a7a7a]">
                  <div className="flex items-baseline gap-1">
                    <span>Người lập đơn: </span>
                    <span className="font-medium text-[#3d98c9]">
                      {createdByLabel || "-"}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span>Người sửa đơn gần nhất: </span>
                    <span className="font-medium text-[#3d98c9]">
                      {updatedByLabel || "-"}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span>Người hoàn thành đơn: </span>
                    <span className="font-medium text-[#3d98c9]">
                      {completedByLabel || "-"}
                    </span>
                  </div>
                  {selectedPaymentTimeLabel && (
                    <div className="flex items-baseline gap-1">
                      <span>{selectedPaymentLabel}: </span>
                      <span className="font-medium text-[#3d98c9]">
                        {selectedPaymentTimeLabel}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex min-w-[148px] flex-col items-end gap-1 text-right">
              <div className="text-[12px] leading-4 text-[#666]">
                <span>Mã HĐ: </span>
                <span className="font-semibold text-[#2790c9]">
                  {orderCodeLabel}
                </span>
              </div>
              {selectedPaymentTimeLabel && (
                <div className="max-w-[220px] rounded-md border border-sky-200 bg-sky-50 px-2 py-1 text-right text-[10px] leading-4 text-sky-700">
                  <div className="font-semibold">{selectedPaymentLabel}</div>
                  <div>{selectedPaymentTimeLabel}</div>
                  {selectedPaymentMeta && <div>{selectedPaymentMeta}</div>}
                </div>
              )}
              <div className="flex flex-col items-end gap-0.5">
                {timelineBadges.map((entry) => (
                  <span
                    key={entry.id}
                    className="inline-flex min-h-[18px] min-w-[132px] items-center justify-between gap-2 rounded-sm bg-[#8d8d8d] px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white"
                  >
                    <span>{entry.label}</span>
                    <span>{entry.value}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="flex min-h-0 flex-1 flex-col">
            <div className="shrink-0 border-b border-[#dfe5ea]">
              <div
                className={cn(
                  orderItemGridClassName,
                  "px-4 py-2.5 text-[13px] font-semibold leading-none text-[#26a7d7]",
                )}
              >
                <div>Sản phẩm & dịch vụ</div>
                <div className="text-center">Số lượng</div>
                <div className="text-right">Giá</div>
                <div className="text-right">Thành tiền</div>
              </div>
            </div>

            {displayOrderItems.length > 0 || voucherUsageRows.length > 0 ? (
              <div
                className={cn(
                  "overflow-hidden border-b border-[#dfe5ea]",
                  shouldClampOrderItems
                    ? "h-[380px] md:h-[440px]"
                    : "h-[280px] md:h-[340px]",
                )}
              >
                <ScrollArea className="h-full">
                  <div>
                    {displayOrderItems.map((item: any, index: number) => {
                      const lineTotal = (item.unit_price || 0) * (item.qty || 0);
                      const discountValue =
                        typeof item.discount_amount === "number"
                          ? item.discount_amount
                          : typeof item.discount_percent === "number"
                            ? (lineTotal * item.discount_percent) / 100
                            : 0;
                      const discountPercentLabel = formatLineDiscountPercent(
                        discountValue,
                        lineTotal,
                      );
                      const lineTotalAfterDiscount = Math.max(
                        0,
                        lineTotal - discountValue,
                      );
                      const itemCode =
                        item.code || item.code_snapshot || item.service_code;
                      const itemTypeLabel = getItemTypeLabel(item);
                      const roleDetails = buildRoleDetails(item);

                      return (
                        <div
                          key={item.id ?? item.order_detail_id ?? `${item.name_snapshot}-${index}`}
                          className={cn(
                            orderItemGridClassName,
                            "border-b border-[#e8e8e8] px-4 py-2 last:border-b-0 [@media(max-height:820px)]:py-1.5",
                          )}
                        >
                          <div className="flex min-w-0 items-start gap-2 [@media(max-height:820px)]:gap-1.5">
                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#e8edf2] bg-[#fbfcfd] text-[#aab4c0] shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] [@media(max-height:820px)]:h-6.5 [@media(max-height:820px)]:w-6.5">
                              <Package className="h-3 w-3" />
                            </div>
                            <div className="min-w-0">
                              <div className="line-clamp-2 break-words text-[13px] font-semibold leading-[18px] text-[#364152] [@media(max-height:820px)]:line-clamp-1 [@media(max-height:820px)]:text-[12px] [@media(max-height:820px)]:leading-4">
                                {item.name_snapshot || item.name || "-"}
                              </div>
                              <div className="mt-0.5 flex flex-wrap items-center gap-1">
                                <span className={orderItemMetaBadgeClassName}>
                                  {itemCode || itemTypeLabel || "-"}
                                </span>
                                {itemTypeLabel && itemCode && (
                                  <span
                                    className={cn(
                                      orderItemMetaBadgeClassName,
                                      "border-[#d6edf8] bg-[#f2f9fd] text-[#2a7faa]",
                                    )}
                                  >
                                    {itemTypeLabel}
                                  </span>
                                )}
                              </div>
                              {roleDetails.length > 0 && (
                                <div className="mt-0.5 flex flex-wrap gap-x-2 gap-y-0">
                                  {roleDetails.map((role) => (
                                    <span
                                      key={`${item.id || itemCode}-${role.label}`}
                                      className={orderItemRoleTextClassName}
                                    >
                                      <span className="text-[#7f8ea3]">{role.label}: </span>
                                      <span className="font-medium text-[#51606f]">
                                        {role.value}
                                      </span>
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="text-center text-[12px] font-semibold leading-5 text-[#4c4c4c]">
                            {item.qty || 0}
                          </div>
                          <div className="text-right text-[12px] font-medium leading-5 text-[#26a7a5]">
                            {formatCurrency(item.unit_price || 0)}
                          </div>
                          <div className="flex flex-col items-end text-right">
                            <div className="text-sm font-bold leading-5 text-green-600">
                              {formatCurrency(lineTotalAfterDiscount)}
                            </div>
                            {discountValue > 0 && (
                              <div className="mt-1 flex justify-end">
                                <span className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                                  -{formatCurrency(discountValue)}
                                  {discountPercentLabel ? (
                                    <span className="text-[9px] text-amber-600">
                                      ({discountPercentLabel})
                                    </span>
                                  ) : null}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}

                    {voucherUsageRows.length > 0 && (
                      <>
                        {/* <div className="border-y border-[#d9edf7] bg-[#f5fbff] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#2790c9]">
                          Ghi nhận sử dụng thẻ
                        </div> */}
                        {voucherUsageRows.map((usageRow) => (
                          <div
                            key={usageRow.id}
                            className={cn(
                              orderItemGridClassName,
                              "border-b border-[#e8e8e8] px-4 py-2 last:border-b-0 [@media(max-height:820px)]:py-1.5",
                            )}
                          >
                            <div className="flex min-w-0 items-start gap-2 [@media(max-height:820px)]:gap-1.5">
                              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#dcedf8] bg-[#f7fbff] text-[#3d98c9] shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] [@media(max-height:820px)]:h-6.5 [@media(max-height:820px)]:w-6.5">
                                <Ticket className="h-3 w-3" />
                              </div>
                              <div className="min-w-0">
                                <div className="line-clamp-2 break-words text-[13px] font-semibold leading-[18px] text-[#35606f] [@media(max-height:820px)]:line-clamp-1 [@media(max-height:820px)]:text-[12px] [@media(max-height:820px)]:leading-4">
                                  {usageRow.title}
                                </div>
                                <div className="mt-0.5 flex flex-wrap items-center gap-1">
                                  <span className="inline-flex items-center rounded-full border border-[#d7e9f5] bg-[#f3f9fd] px-2 py-0.5 text-[10px] font-medium leading-4 text-[#4f7790]">
                                    {usageRow.badge}
                                  </span>
                                  <span className="inline-flex items-center rounded-full border border-[#e0edf6] bg-white px-1.5 py-0 text-[9px] font-medium leading-4 text-[#627789]">
                                    {usageRow.subtitle}
                                  </span>
                                </div>
                                {usageRow.roles.length > 0 && (
                                  <div className="mt-0.5 flex flex-wrap gap-x-2 gap-y-0">
                                    {usageRow.roles.map((role: { label: string; value: string }) => (
                                      <span
                                        key={`${usageRow.id}-${role.label}`}
                                        className="text-[10px] leading-4 text-[#5c6b7a]"
                                      >
                                        <span className="text-[#7f8ea3]">{role.label}: </span>
                                        <span className="font-medium text-[#51606f]">
                                          {role.value}
                                        </span>
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="text-center text-[12px] font-semibold leading-5 text-[#4c4c4c]">
                              {usageRow.quantityLabel}
                            </div>
                            <div className="text-right text-[11px] font-medium leading-5 text-[#7a8a99]">
                              {usageRow.amountLabel}
                            </div>
                            <div className="text-right text-[12px] font-semibold leading-5 text-[#26a7a5]">
                              {formatCurrency(usageRow.totalAmount)}
                            </div>
                          </div>
                        ))}
                      </>
                    )}
                  </div>
                </ScrollArea>
              </div>
            ) : (
              <div className="border-b border-[#e8e8e8] px-4 py-6 text-center text-[13px] text-[#888]">
                Chưa có sản phẩm hoặc dịch vụ trong đơn hàng này.
              </div>
            )}
          </div>

          <div className="shrink-0 space-y-1 px-4 py-3 text-[13px] leading-4">
            <div className="flex items-center justify-between gap-3 text-[#646c7a]">
              <span className="font-semibold">Thành tiền</span>
              <span className="text-[14px] font-semibold text-[#26a7a5]">
                {formatCurrency(subtotalAmount)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 text-[#f06464]">
              <span className="font-semibold">Giảm giá</span>
              <span className="text-[14px] font-semibold">
                {formatCurrency(totalDiscountAmount)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 text-[#f06464]">
              <span className="font-semibold">Thẻ giảm giá/voucher</span>
              <span className="text-[14px] font-semibold">
                {formatCurrency(couponDiscountTotal)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 text-[#1ca8c8]">
              <span className="font-semibold">{moneyVoucherLabel}</span>
              <span className="text-[14px] font-semibold">
                {moneyVoucherTotalDisplay > 0
                  ? `- ${formatCurrency(moneyVoucherTotalDisplay)}`
                  : formatCurrency(0)}
              </span>
            </div>
            {feeTotal > 0 && (
              <div className="flex items-center justify-between gap-3 text-[#646c7a]">
                <span className="font-semibold">Phụ phí</span>
                <span className="text-[14px] font-semibold text-[#26a7a5]">
                  {formatCurrency(feeTotal)}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between gap-3 text-[#7a5fb8]">
              <span className="font-semibold">Thuế VAT</span>
              <span className="text-[14px] font-semibold">
                {formatCurrency(taxTotal)}
              </span>
            </div>
          </div>

          <div className="shrink-0 border-t border-[#e5e5e5] px-4 py-3">
            <div className="flex items-end justify-between gap-3">
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="text-[18px] font-bold leading-none text-[#556270]">
                  Tổng tiền
                </span>
                <span className="text-[12px] font-semibold text-[#f06464]">
                  (Điểm thưởng: {customerRewardPoints})
                </span>
              </div>
              <span className="text-[20px] font-bold leading-none text-[#15a6dd]">
                {formatCurrency(displayTotalAmount)}
              </span>
            </div>

            <div className="mt-2.5 border-t border-[#e5e5e5] pt-2.5">
              <div className="mb-1.5 text-[13px] font-semibold leading-4 text-[#666]">
                Thông tin thanh toán
              </div>
              <div className="space-y-0.5 text-[13px] leading-5">
                <div className="flex items-center justify-between gap-3 text-[#646c7a]">
                  <span className="font-semibold">Tiền khách hàng đưa</span>
                  <span className="text-[14px] font-semibold text-[#26a7a5]">
                    {formatCurrency(visiblePaidByCustomer)}
                  </span>
                </div>
                <div
                  className={cn(
                    "flex items-center justify-between gap-3",
                    visibleDebtRemaining > 0
                      ? "text-[#f06464]"
                      : "text-[#26a7a5]",
                  )}
                >
                  <span className="font-semibold">
                    {visibleDebtRemaining > 0 ? "Còn nợ" : "Trả lại"}
                  </span>
                  <span className="text-[14px] font-semibold">
                    {formatCurrency(
                      visibleDebtRemaining > 0
                        ? visibleDebtRemaining
                        : visibleChangeAmount,
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 text-[#646c7a]">
                  <span className="font-semibold">Tiền mặt</span>
                  <span className="text-[14px] font-semibold text-[#26a7a5]">
                    {formatCurrency(cashPaymentAmount)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 text-[#646c7a]">
                  <span className="font-semibold">Chuyển khoản</span>
                  <span className="text-[14px] font-semibold text-[#26a7a5]">
                    {formatCurrency(transferPaymentAmount)}
                  </span>
                </div>
                {otherVisiblePaymentRows.map((entry) => (
                  <div
                    key={`${entry.label}-${entry.amount}`}
                    className="flex items-center justify-between gap-3 text-[#646c7a]"
                  >
                    <span className="font-semibold">{entry.label}</span>
                    <span className="text-[14px] font-semibold text-[#26a7a5]">
                      {formatCurrency(Number(entry.amount || 0))}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-2.5 border-t border-[#e5e5e5] pt-2.5 text-[13px] font-medium text-[#3d98c9]">
              {hasVatInvoice ? "Đã có hoá đơn VAT" : "Chưa có hoá đơn VAT"}
            </div>
          </div>
        </div>

        <div className="shrink-0 border-t border-[#d9d9d9] bg-[#fafafa] px-4 py-2.5">
          <div className="text-[13px] leading-4 text-[#777]">
            <span>Cơ sở: </span>
            <span className="font-medium text-[#3d98c9]">
              {footerBranchLabel}
            </span>
          </div>
          <div className={cn("mt-2", footerActionButtonsClassName)}>
            {paymentHistoryGroups.length > 0 && (
              <Button
                type="button"
                onClick={() => setIsPaymentHistoryOpen(true)}
                className={cn(
                  footerActionButtonClassName,
                  "border border-[#0f8bca] bg-[#189fdb] text-white hover:bg-[#118cc2]",
                )}
              >
                <span className={cn(footerActionIconClassName, "border-r border-[#0f8bca] text-white")}>
                  <History className="h-4 w-4 text-white" />
                </span>
                <span className="min-w-0 truncate">Lịch sử thanh toán</span>
              </Button>
            )}
            <Button
              type="button"
              onClick={() => setIsAdjustmentHistoryOpen(true)}
              className={cn(
                footerActionButtonClassName,
                "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
              )}
            >
              <span className={cn(footerActionIconClassName, "border-r border-slate-300 text-slate-700")}>
                <ClipboardList className="h-4 w-4" />
              </span>
              <span className="min-w-0 truncate">
                Lịch sử chỉnh sửa{adjustmentCount > 0 ? ` (${adjustmentCount})` : ""}
              </span>
            </Button>
            {canPayDebt && (
              <Button
                type="button"
                onClick={() => setIsDebtModalOpen(true)}
                className={cn(
                  footerActionButtonClassName,
                  "border border-[#d79024] bg-[#f3a735] text-white hover:bg-[#e1982a]",
                )}
              >
                <span className={cn(footerActionIconClassName, "border-r border-[#d79024] text-white")}>
                  <Wallet className="h-4 w-4 text-white" />
                </span>
                <span className="min-w-0 truncate">Thanh toán nợ</span>
              </Button>
            )}
            {canCompleteDebt && (
              <Button
                type="button"
                onClick={handleCompleteDebt}
                disabled={isCompletingOrder}
                className={cn(
                  footerActionButtonClassName,
                  "border border-[#18915f] bg-[#21a56e] text-white hover:bg-[#1a965f] disabled:cursor-not-allowed disabled:opacity-70",
                )}
              >
                <span className={cn(footerActionIconClassName, "border-r border-[#18915f] text-white")}>
                  <CheckCircle className="h-4 w-4 text-white" />
                </span>
                <span className="min-w-0 truncate">
                  {isCompletingOrder ? "Đang hoàn thành..." : "Hoàn thành nợ"}
                </span>
              </Button>
            )}
            {shouldContinuePaymentInCashier && (
              <Button
                type="button"
                onClick={handleContinuePaymentInCashier}
                className={cn(
                  footerActionButtonClassName,
                  "border border-[#18915f] bg-[#21a56e] text-white hover:bg-[#1a965f]",
                )}
              >
                <span className={cn(footerActionIconClassName, "border-r border-[#18915f] text-white")}>
                  <CreditCard className="h-4 w-4 text-white" />
                </span>
                <span className="min-w-0 truncate">Tiếp tục tại thu ngân</span>
              </Button>
            )}
            {canEditOrder && (
              <Button
                type="button"
                onClick={handleEditOrder}
                className={cn(
                  footerActionButtonClassName,
                  "border border-[#287ce6] bg-white text-[#2b78d0] hover:bg-[#f3f8ff]",
                )}
              >
                <span className={cn(footerActionIconClassName, "border-r border-[#287ce6] text-[#2b78d0]")}>
                  <Pencil className="h-4 w-4" />
                </span>
                <span className="min-w-0 truncate">{editOrderButtonLabel}</span>
              </Button>
            )}
            <Button
              type="button"
              onClick={onClose}
              className={cn(
                footerActionButtonClassName,
                "border border-[#e24d00] bg-[#ff5a00] text-white hover:bg-[#e65100]",
              )}
            >
              <span className={cn(footerActionIconClassName, "border-r border-[#e24d00] text-white")}>
                <X className="h-4 w-4 text-white" />
              </span>
              <span className="min-w-0 truncate">Đóng</span>
            </Button>
          </div>
        </div>

        <Sheet
          open={isPaymentHistoryOpen}
          onOpenChange={setIsPaymentHistoryOpen}
        >
          <SheetContent
            side="right"
            className="w-full max-w-[560px] gap-0 p-0 sm:max-w-[560px]"
          >
            <SheetHeader className="border-b bg-card px-4 py-3">
              <SheetTitle className="flex items-center gap-2 text-base">
                <History className="h-4 w-4 text-primary" />
                Lịch sử thanh toán
              </SheetTitle>
              <div className="text-xs text-muted-foreground">
                Đơn hàng {orderDetails?.code || order.code}
              </div>
            </SheetHeader>
            <div className="min-h-0 flex-1 overflow-hidden bg-slate-50">
              <ScrollArea className="h-full">
                <div className="space-y-3 p-4">
                  {paymentHistoryGroups.map((group) =>
                    group.kind === "debt" ? (
                      <div
                        key={group.id}
                        className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 font-medium text-amber-800">
                              <span>{group.label}</span>
                              <Badge
                                variant="secondary"
                                className="h-5 bg-amber-100 px-2 text-[10px] text-amber-700"
                              >
                                Chưa thu
                              </Badge>
                            </div>
                            <div className="mt-1 text-amber-700/90">
                              {group.note && <span>{group.note} </span>}
                              {group.methodLabel && (
                                <span>Phương thức: {group.methodLabel} </span>
                              )}
                              {group.refCode && <span>Mã: {group.refCode} </span>}
                              {group.transferAt && (
                                <span>
                                  Chuyển lúc: {getDateTime(group.transferAt, "datetime")}{" "}
                                </span>
                              )}
                              {group.createdDate && (
                                <span>
                                  Ghi nhận lúc: {getDateTime(group.createdDate, "datetime")}
                                </span>
                              )}
                            </div>
                          </div>
                          <span className="shrink-0 font-bold text-amber-600">
                            {formatCurrency(group.amount || 0)}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div
                        key={group.id}
                        className={cn(
                          "rounded-lg border border-border bg-white px-3 py-2.5",
                          group.items.some((item) => matchesSelectedPayment(item.id))
                            ? "border-sky-300 ring-1 ring-sky-200"
                            : "",
                        )}
                      >
                        <div className="flex items-center justify-between gap-3 text-xs">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 font-medium text-foreground">
                              <span>{group.sequenceLabel}</span>
                              {group.items.length > 1 && (
                                <Badge
                                  variant="secondary"
                                  className="h-5 bg-blue-100 px-2 text-[10px] text-blue-700"
                                >
                                  {group.items.length} hình thức
                                </Badge>
                              )}
                            </div>
                            {group.createdDate && (
                              <div className="text-muted-foreground">
                                Ghi nhận lúc: {getDateTime(group.createdDate, "datetime")}
                              </div>
                            )}
                          </div>
                          <span className="shrink-0 text-sm font-bold text-primary">
                            {formatCurrency(group.totalAmount)}
                          </span>
                        </div>

                        <div className="mt-2 space-y-1.5">
                          {group.items.map((item) => (
                            <div
                              key={item.id}
                              className={cn(
                                "rounded-md bg-slate-50 px-2.5 py-2 text-xs",
                                matchesSelectedPayment(item.id)
                                  ? "border border-sky-300 bg-sky-50"
                                  : "",
                              )}
                            >
                              <div className="flex items-center justify-between gap-3">
                                <span className="font-medium">{item.label}</span>
                                <span className="shrink-0 font-semibold text-foreground">
                                  {formatCurrency(item.amount)}
                                </span>
                              </div>
                              {(item.refCode ||
                                item.receiverBankName ||
                                item.transferAt) && (
                                  <div className="mt-1 text-muted-foreground">
                                    {item.refCode && <span>Mã: {item.refCode} </span>}
                                    {item.receiverBankName && (
                                      <span>
                                        TK nhận: {item.receiverBankName} -{" "}
                                        {item.receiverAccountNumber || "-"} -{" "}
                                        {item.receiverAccountName || "-"}{" "}
                                      </span>
                                    )}
                                    {item.transferAt && (
                                      <span>
                                        Chuyển lúc:{" "}
                                        {getDateTime(item.transferAt, "datetime")}
                                      </span>
                                    )}
                                  </div>
                                )}
                            </div>
                          ))}
                        </div>
                      </div>
                    ),
                  )}
                </div>
              </ScrollArea>
            </div>
          </SheetContent>
        </Sheet>
        <OrderAdjustmentHistorySheet
          orderId={currentOrderId}
          orderCode={orderDetails?.code || order.code}
          open={isAdjustmentHistoryOpen}
          onOpenChange={setIsAdjustmentHistoryOpen}
        />
        {currentOrderId ? (
          <DebtUpdateModal
            isOpen={isDebtModalOpen}
            onOpenChange={setIsDebtModalOpen}
            debtRemaining={debtRemaining}
            orderId={currentOrderId}
            branchId={branchId}
            listOrderId={currentOrderId}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
