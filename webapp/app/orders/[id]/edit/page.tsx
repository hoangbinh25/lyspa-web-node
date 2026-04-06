"use client";

import { ProtectedRoute } from "@/components/auth/protected-route";
import {
  OrderItemEditModal,
  type OrderItemEditValues,
} from "@/components/cashier/order-item-edit-modal";
import { ProductList } from "@/components/cashier/product-list";
import { ServiceList } from "@/components/cashier/service-list";
import { ServiceCardsModal } from "@/components/cashier/service-cards-modal";
import { CheckoutSidebar } from "@/components/orders/CheckoutSidebar";
import { OrderEditLeftPane } from "@/components/orders/order-edit-left-pane";
import { OrderEditPosLeftPane } from "@/components/orders/order-edit-pos-left-pane";
import { OrderEditRightPane } from "@/components/orders/order-edit-right-pane";
import { OrderEditGuideModal } from "@/components/orders/order-edit-guide-modal";
import OrderAdjustmentHistorySheet from "@/components/orders/order-adjustment-history-sheet";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { NumberInput } from "@/components/ui/number-input";
import OrderDiscountModal from "@/components/modals/order-discount-modal";
import {
  CouponSelectionModal,
  type CouponEligibilityEntry,
} from "@/components/modals/coupon-selection-modal";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useBranch } from "@/contexts/branch-context";
import { useAuth } from "@/contexts/auth-context";
import type {
  IOrderAdjustmentRequest,
  IOrderAdjustmentItemDelta,
  IOrderAdjustmentVoucherServiceDelta,
  IOrderAdjustmentVoucherDelta,
  IOrderPaymentInfoUpdate,
  IOrderPaymentPayload,
  IOrderVoucherInfo,
} from "@/lib/api/order";
import type { IProductListItem } from "@/lib/api/product";
import type { IServiceListItem } from "@/lib/api/service";
import type { IUsedVoucher, IVoucherItem } from "@/lib/api/voucher";
import {
  DebtStatus,
  OrderItemType,
  OrderItemTypeLabel,
  OrderStatus,
  OwnershipStatus,
  PaymentMethod,
  PaymentStatus,
  TransactionStatus,
} from "@/lib/types/enum";
import { PaymentMethodLabel } from "@/lib/types/enum";
import {
  CardType,
  getVoucherInitialUses,
  getVoucherRemainingUses,
} from "@/lib/types/voucher";
import { formatCurrencyVND } from "@/lib/utils/currency";
import {
  buildOrderAdjustmentMetadataJson,
  buildOrderAdjustmentSummaryItems,
  inferOrderAdjustmentType,
} from "@/lib/utils/order-adjustment-history";
import { getDateTime } from "@/lib/utils/time";
import { ORDER_ADJUSTMENT_APPROVAL_ENABLED } from "@/lib/utils/order-features";
import {
  useAdjustOrder,
  useGetOrderDetail,
  useUpdateOrder,
} from "@/queries/order";
import { useGetBranchDetail } from "@/queries/branches";
import { useCustomer } from "@/queries/useCustomers";
import { useGetUsableCoupons } from "@/queries/promotion";
import { useGetCustomerVouchers, useGetVouchers } from "@/queries/voucher";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Package,
  Phone,
  Save,
  Search,
  ShoppingCart,
  User,
  X,
  Clock,
  CheckCircle,
  DollarSign,
  AlertTriangle,
  Loader2,
  Receipt,
  Building2,
  Hash,
  Calendar,
  Plus,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  CreditCard,
  Banknote,
  Wallet,
  Percent,
  Tag,
  Trash2,
  Pencil,
  ClipboardList,
  Layers,
} from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { Fragment, useEffect, useMemo, useState, useCallback } from "react";
import { toast } from "sonner";
import { useOrderForm, OrderFormProvider } from "@/contexts/order-form-context";
import {
  type OrderItem,
  transformOrderDataToApiFormat,
  type VoucherUsageEntry,
  type VoucherMoneyEntry,
} from "@/contexts/reducer";
import type { IPromotionCondition } from "@/lib/api/promotion";
import { Suspense } from "react";
import Loading from "./loading";
import { AUTH_STORAGE_KEYS } from "@/lib/auth/utils";

type PendingAddItem =
  | { kind: "service"; item: IServiceListItem }
  | { kind: "product"; item: IProductListItem }
  | { kind: "voucher"; item: IVoucherItem };

type TransferMeta = {
  receiver_branch_id?: number;
  receiver_branch_bank_account_id?: number;
  receiver_bank_name?: string;
  receiver_account_number?: string;
  receiver_account_name?: string;
  transfer_at?: string;
};

const toDateTimeLocalValue = (input?: string | null) => {
  if (!input) return "";
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const toIsoDateTime = (input?: string) => {
  if (!input) return "";
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString();
};

const hasValidTransferSnapshot = (input: {
  receiver_branch_bank_account_id?: number;
  receiver_bank_name?: string;
  receiver_account_number?: string;
  receiver_account_name?: string;
}) =>
  typeof input.receiver_branch_bank_account_id === "number" &&
  !!input.receiver_bank_name &&
  !!input.receiver_account_number &&
  !!input.receiver_account_name;

const requiresReceiverAccount = (method?: PaymentMethod) =>
  method === PaymentMethod.BankTransfer || method === PaymentMethod.CreditCard;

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

const normalizePaymentMethodValue = (method: unknown): PaymentMethod => {
  if (typeof method === "number") return method as PaymentMethod;
  if (typeof method === "string") {
    const found = Object.entries(PaymentMethodLabel).find(
      ([, label]) => label === method,
    );
    if (found) return Number(found[0]) as PaymentMethod;
  }
  return PaymentMethod.Cash;
};

const parsePaymentBreakdownSnapshot = (input: unknown) => {
  if (!input) return null;
  if (typeof input === "string") {
    try {
      return JSON.parse(input) as Record<string, unknown>;
    } catch {
      return null;
    }
  }
  if (typeof input === "object") {
    return input as Record<string, unknown>;
  }
  return null;
};

const hasVoucherBreakdown = (input: unknown) => {
  const snapshot = parsePaymentBreakdownSnapshot(input);
  if (!snapshot) return false;
  const voucherInfor = snapshot.voucherInfor ?? snapshot.voucher_infor;
  const voucherMoneyApplied =
    snapshot.voucherMoneyApplied ?? snapshot.voucher_money_applied;
  return Boolean(voucherInfor) || Array.isArray(voucherMoneyApplied);
};

const normalizeEditablePaymentEntries = (
  rawPayments: unknown,
): IOrderPaymentPayload[] => {
  if (!Array.isArray(rawPayments)) return [];

  return rawPayments
    .map((payment) => payment as Record<string, any>)
    .filter((payment) => {
      const amount = Number(
        payment?.amount ?? payment?.value ?? payment?.total ?? 0,
      );
      if (!(amount > 0)) return false;
      const status =
        payment?.payment_status ??
        payment?.paymentStatus ??
        payment?.status ??
        payment?.transaction_status ??
        payment?.transactionStatus;
      if (!isSettledPaymentStatus(status)) return false;
      return !hasVoucherBreakdown(
        payment?.payment_breakdown_snapshot ?? payment?.paymentBreakdownSnapshot,
      );
    })
    .map((payment) => ({
      method: normalizePaymentMethodValue(
        payment.method ??
          payment.payment_method ??
          payment.paymentMethod ??
          payment.payment_method_id,
      ),
      amount: Number(payment.amount ?? payment.value ?? payment.total ?? 0),
      ref_code:
        payment.ref_code ?? payment.refCode ?? payment.reference_code ?? "",
      ...(typeof payment.receiver_branch_id === "number"
        ? { receiver_branch_id: payment.receiver_branch_id }
        : typeof payment.receiverBranchId === "number"
          ? { receiver_branch_id: payment.receiverBranchId }
          : {}),
      ...(typeof payment.receiver_branch_bank_account_id === "number"
        ? {
            receiver_branch_bank_account_id:
              payment.receiver_branch_bank_account_id,
          }
        : typeof payment.receiverBranchBankAccountId === "number"
          ? {
              receiver_branch_bank_account_id:
                payment.receiverBranchBankAccountId,
            }
          : {}),
      ...((payment.receiver_bank_name ?? payment.receiverBankName)
        ? {
            receiver_bank_name:
              payment.receiver_bank_name ?? payment.receiverBankName,
          }
        : {}),
      ...((payment.receiver_account_number ?? payment.receiverAccountNumber)
        ? {
            receiver_account_number:
              payment.receiver_account_number ?? payment.receiverAccountNumber,
          }
        : {}),
      ...((payment.receiver_account_name ?? payment.receiverAccountName)
        ? {
            receiver_account_name:
              payment.receiver_account_name ?? payment.receiverAccountName,
          }
        : {}),
      ...((payment.transfer_at ?? payment.transferAt)
        ? { transfer_at: payment.transfer_at ?? payment.transferAt }
        : {}),
    }))
    .sort((left, right) => {
      const leftKey = `${left.method}|${left.amount}|${left.ref_code ?? ""}`;
      const rightKey = `${right.method}|${right.amount}|${right.ref_code ?? ""}`;
      return leftKey.localeCompare(rightKey);
    });
};

const getVoucherMoneyAppliedTotal = (orderDetails: Record<string, any> | undefined) => {
  if (!orderDetails) return 0;

  const directEntries = Array.isArray(orderDetails?.voucher_money_applied)
    ? orderDetails.voucher_money_applied
    : Array.isArray(orderDetails?.voucherMoneyApplied)
      ? orderDetails.voucherMoneyApplied
      : [];
  const directTotal = directEntries.reduce(
    (sum: number, entry: any) => sum + Math.max(0, Number(entry?.amount || 0)),
    0,
  );
  if (directTotal > 0) {
    return directTotal;
  }

  const voucherInforMoney = Array.isArray(orderDetails?.voucher_infor?.money)
    ? orderDetails.voucher_infor.money
    : Array.isArray(orderDetails?.voucherInfor?.money)
      ? orderDetails.voucherInfor.money
      : [];
  return voucherInforMoney.reduce(
    (sum: number, entry: any) => sum + Math.max(0, Number(entry?.amount || 0)),
    0,
  );
};

const normalizeVoucherMoneyEntriesForComparison = (entries: unknown) =>
  (Array.isArray(entries) ? entries : [])
    .map((entry) => entry as Record<string, any>)
    .filter((entry) => Number.isFinite(entry.customer_voucher_id))
    .map((entry) => ({
      customer_voucher_id: entry.customer_voucher_id as number,
      ...(entry.row_version ? { row_version: entry.row_version as string } : {}),
      ...(typeof entry.amount === "number" ? { amount: entry.amount } : {}),
    }))
    .sort((left, right) => left.customer_voucher_id - right.customer_voucher_id);

const normalizeVoucherUsageEntriesForComparison = (entries: unknown) =>
  (Array.isArray(entries) ? entries : [])
    .map((entry) => entry as Record<string, any>)
    .filter((entry) => Number.isFinite(entry.customer_voucher_id))
    .map((entry) => ({
      customer_voucher_id: entry.customer_voucher_id as number,
      ...(entry.row_version ? { row_version: entry.row_version as string } : {}),
      usage_items: (Array.isArray(entry.usage_items) ? entry.usage_items : [])
        .map((item) => item as Record<string, any>)
        .filter((item) => Number(item.qty || 0) > 0)
        .map((item) => {
          const serviceEmployeeIds = Array.isArray(item.service_employee_ids)
            ? item.service_employee_ids.filter((id) => Number.isFinite(id))
            : Number.isFinite(item.service_employee_id)
              ? [item.service_employee_id]
              : [];
          return {
            ...(Number.isFinite(item.service_id)
              ? { service_id: item.service_id as number }
              : {}),
            qty: Math.max(0, Math.floor(Number(item.qty || 0))),
            ...(serviceEmployeeIds.length
              ? { service_employee_ids: serviceEmployeeIds }
              : {}),
          };
        })
        .sort((left, right) => {
          const leftServiceId =
            typeof left.service_id === "number" ? left.service_id : -1;
          const rightServiceId =
            typeof right.service_id === "number" ? right.service_id : -1;
          if (leftServiceId !== rightServiceId) {
            return leftServiceId - rightServiceId;
          }
          return left.qty - right.qty;
        }),
    }))
    .filter((entry) => entry.usage_items.length > 0)
    .sort((left, right) => left.customer_voucher_id - right.customer_voucher_id);

const normalizeVoucherInforForComparison = (
  info: unknown,
): IOrderVoucherInfo | undefined => {
  const money = normalizeVoucherMoneyEntriesForComparison(
    (info as Record<string, unknown> | undefined)?.money,
  );
  const times = normalizeVoucherUsageEntriesForComparison(
    (info as Record<string, unknown> | undefined)?.times,
  );
  const combo = normalizeVoucherUsageEntriesForComparison(
    (info as Record<string, unknown> | undefined)?.combo,
  );

  if (!money.length && !times.length && !combo.length) {
    return undefined;
  }

  return {
    ...(money.length ? { money } : {}),
    ...(times.length ? { times } : {}),
    ...(combo.length ? { combo } : {}),
  };
};

const normalizePaymentInforForComparison = (
  payment: Record<string, any> | undefined,
): IOrderPaymentInfoUpdate => ({
  method: normalizePaymentMethodValue(payment?.method),
  ref_code: payment?.ref_code || "",
  ...(typeof payment?.payment_status === "number"
    ? { payment_status: payment.payment_status as PaymentStatus }
    : {}),
  ...(typeof payment?.debt_status === "number"
    ? { debt_status: payment.debt_status as DebtStatus }
    : {}),
  ...(typeof payment?.receiver_branch_id === "number"
    ? { receiver_branch_id: payment.receiver_branch_id as number }
    : {}),
  ...(typeof payment?.receiver_branch_bank_account_id === "number"
    ? {
        receiver_branch_bank_account_id:
          payment.receiver_branch_bank_account_id as number,
      }
    : {}),
  ...(payment?.receiver_bank_name
    ? { receiver_bank_name: payment.receiver_bank_name as string }
    : {}),
  ...(payment?.receiver_account_number
    ? { receiver_account_number: payment.receiver_account_number as string }
    : {}),
  ...(payment?.receiver_account_name
    ? { receiver_account_name: payment.receiver_account_name as string }
    : {}),
  ...(payment?.transfer_at ? { transfer_at: payment.transfer_at as string } : {}),
});

const normalizeOrderItemType = (
  rawType: unknown,
  fallback: OrderItemType = OrderItemType.ServiceSession,
): OrderItemType => {
  if (typeof rawType === "number" && rawType in OrderItemTypeLabel) {
    return rawType as OrderItemType;
  }

  if (typeof rawType === "string") {
    const normalized = rawType.trim().toLowerCase();
    if (
      normalized === "1" ||
      normalized.includes("service") ||
      normalized.includes("dịch vụ")
    ) {
      return OrderItemType.ServiceSession;
    }
    if (
      normalized === "2" ||
      normalized.includes("product") ||
      normalized.includes("sản phẩm")
    ) {
      return OrderItemType.Product;
    }
    if (
      normalized === "3" ||
      normalized.includes("voucher") ||
      normalized.includes("card") ||
      normalized.includes("thẻ")
    ) {
      return OrderItemType.Voucher;
    }
  }

  return fallback;
};

function OrderEditContent() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useParams();
  const orderId = Number(params.id);
  const { selectedBranchId } = useBranch();
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState<"services" | "products" | "cards">(
    "services",
  );
  const [cardSearchTerm, setCardSearchTerm] = useState("");
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);
  const [editItem, setEditItem] = useState<OrderItem | null>(null);
  const [pendingAddItem, setPendingAddItem] = useState<PendingAddItem | null>(
    null,
  );
  const [isSaving, setIsSaving] = useState(false);
  const [isServiceCardsOpen, setIsServiceCardsOpen] = useState(false);
  const [isOrderDiscountModalOpen, setIsOrderDiscountModalOpen] =
    useState(false);
  const [isCouponModalOpen, setIsCouponModalOpen] = useState(false);
  const [isGuideModalOpen, setIsGuideModalOpen] = useState(false);
  const [initialSnapshot, setInitialSnapshot] = useState<string>("");
  const [paymentInput, setPaymentInput] = useState<number>(0);
  const [adjustmentReason, setAdjustmentReason] = useState("");
  const [preferredPaymentMethod, setPreferredPaymentMethod] =
    useState<PaymentMethod | null>(null);
  const [isForceAdjustment, setIsForceAdjustment] = useState(false);
  const [isAdjustmentModalOpen, setIsAdjustmentModalOpen] = useState(false);
  const [isAdjustmentHistoryOpen, setIsAdjustmentHistoryOpen] = useState(false);
  const [paymentConfirmTick, setPaymentConfirmTick] = useState(0);
  const [serviceCardModalPreset, setServiceCardModalPreset] = useState<{
    customerVoucherId: number;
    step: "select" | "assign";
  } | null>(null);
  const [pendingVoucherUsage, setPendingVoucherUsage] = useState<{
    kind: "times" | "combo";
    entryIndex: number;
    itemIndex?: number;
    item: OrderItem;
  } | null>(null);
  const [moneyModalState, setMoneyModalState] = useState<{
    open: boolean;
    mode: "add" | "edit";
    index?: number;
    customerVoucherId: number;
    amount: number;
  }>({
    open: false,
    mode: "add",
    customerVoucherId: 0,
    amount: 0,
  });
  const [adjustmentResult, setAdjustmentResult] = useState<{
    status?: string | null;
    warning?: string | null;
    errorCode?: string | null;
    approvedBy?: string | null;
    approvedAt?: string | null;
  } | null>(null);

  // Collapsible states
  const [isItemsOpen, setIsItemsOpen] = useState(true);
  const [isCardsOpen, setIsCardsOpen] = useState(true);
  const [isDiscountOpen, setIsDiscountOpen] = useState(true);
  const [isPaymentOpen, setIsPaymentOpen] = useState(true);

  const { data: orderData, isLoading: isLoadingOrder } =
    useGetOrderDetail(orderId);
  const orderDetails = orderData?.items;
  const adjustmentCount = Number(orderDetails?.adjustment_count ?? 0);
  const isAdjustmentMode =
    ORDER_ADJUSTMENT_APPROVAL_ENABLED &&
    orderDetails?.status === OrderStatus.Completed;
  const canForceAdjustment =
    user?.role === "Admin" || user?.role === "Manager";


  const customerId = orderDetails?.customer_id;
  const { data: customer } = useCustomer(customerId);

  const invalidateAffectedCustomerQueries = async () => {
    const affectedCustomerId = Number(state.customer.id || customerId || 0);
    const invalidations: Promise<void>[] = [
      queryClient.invalidateQueries({ queryKey: ["order-detail", orderId] }),
      queryClient.invalidateQueries({ queryKey: ["list-orders"] }),
      queryClient.invalidateQueries({ queryKey: ["list-orders-page"] }),
      queryClient.invalidateQueries({ queryKey: ["orderOverview"] }),
      queryClient.invalidateQueries({ queryKey: ["orderCompleted"] }),
      queryClient.invalidateQueries({ queryKey: ["paymentHistory"] }),
      queryClient.invalidateQueries({ queryKey: ["customerVoucherUsageHistory"] }),
      queryClient.invalidateQueries({ queryKey: ["used-vouchers"] }),
      queryClient.invalidateQueries({ queryKey: ["customer-vouchers"] }),
      queryClient.invalidateQueries({ queryKey: ["customer-voucher"] }),
      queryClient.invalidateQueries({ queryKey: ["overview-voucher-used"] }),
      queryClient.invalidateQueries({ queryKey: ["voucher-overview"] }),
      queryClient.invalidateQueries({ queryKey: ["voucher-statistics"] }),
      queryClient.invalidateQueries({ queryKey: ["customers"] }),
      queryClient.invalidateQueries({ queryKey: ["customer-dashboard"] }),
    ];

    if (affectedCustomerId > 0) {
      invalidations.push(
        queryClient.invalidateQueries({
          queryKey: ["customer", affectedCustomerId],
        }),
        queryClient.invalidateQueries({
          queryKey: ["purchased-services", affectedCustomerId],
        }),
        queryClient.invalidateQueries({
          queryKey: ["purchased-products", affectedCustomerId],
        }),
        queryClient.invalidateQueries({
          queryKey: ["customer-vouchers", affectedCustomerId],
        }),
      );
    }

    await Promise.all(invalidations);
  };

  const { mutateAsync: updateOrder } = useUpdateOrder();
  const { mutateAsync: adjustOrder } = useAdjustOrder();

  const accountId = useMemo(() => {
    if (typeof window === "undefined") return undefined;
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEYS.ACCOUNT_ID);
    const parsed = raw ? Number(raw) : Number.NaN;
    return Number.isFinite(parsed) ? parsed : undefined;
  }, []);

  const {
    state,
    orderPatch,
    itemAdd,
    itemUpdateById,
    itemRemoveById,
    itemsSet,
    hydrate,
    paymentsPatch,
    voucherInforPatch,
    addVoucher,
  } = useOrderForm();
  const receiverBranchId =
    state.branch_id || orderDetails?.branch_id || selectedBranchId || 0;
  const { data: receiverBranchDetail } = useGetBranchDetail(receiverBranchId, {
    enabled: Boolean(receiverBranchId),
  });
  const receiverBankAccounts = useMemo(
    () => receiverBranchDetail?.bank_accounts ?? [],
    [receiverBranchDetail],
  );
  const defaultReceiverBankAccount = useMemo(
    () =>
      receiverBankAccounts.find((account) => account.is_default) ||
      receiverBankAccounts[0],
    [receiverBankAccounts],
  );
  const { data: customerVouchers } = useGetCustomerVouchers(
    Number(state.customer.id || customerId || 0),
    {
      page_size: 20,
      ownership_status: OwnershipStatus.Purchased,
      types: [CardType.ByUsageCount, CardType.Combo, CardType.ByAmount],
      text_search: cardSearchTerm || undefined,
    },
  );
  const availableCardsQuery = useGetVouchers({
    page_size: 30,
    text_search: cardSearchTerm || undefined,
  });
  const availableCards = useMemo(
    () =>
      availableCardsQuery.data?.pages.flatMap((page) =>
        Array.isArray(page?.items) ? page.items : [],
      ) ?? [],
    [availableCardsQuery.data],
  );
  const purchasedCards = useMemo(
    () => customerVouchers?.items ?? [],
    [customerVouchers],
  );
  const purchasedBalanceCards = useMemo(
    () =>
      purchasedCards.filter(
        (voucher) =>
          voucher.type === CardType.ByAmount &&
          voucher.status_name !== "Đã thu hồi" &&
          voucher.status_name !== "Đã khóa",
      ),
    [purchasedCards],
  );
  const purchasedUsageIds = useMemo(
    () =>
      new Set(
        [...(state.voucher_infor.times || []), ...(state.voucher_infor.combo || [])]
          .map((entry) => entry.customer_voucher_id)
          .filter((id): id is number => Number.isFinite(id)),
      ),
    [state.voucher_infor.combo, state.voucher_infor.times],
  );
  const purchasedVoucherItemIds = useMemo(
    () =>
      new Set(
        state.items
          .filter((item) => item.type === OrderItemType.Voucher && item.price > 0)
          .map((item) => item.id),
      ),
    [state.items],
  );

  // Coupon API
  const { data: usableCouponsResponse, isFetching: isUsableCouponsFetching } =
    useGetUsableCoupons(
    {
      customer_id: state.customer.id || undefined,
      branch_id: state.branch_id || undefined,
      account_id: accountId,
      page_index: 1,
      page_size: 50,
    },
    {
      enabled: !!state.customer.id,
    },
    );
  const usableCoupons = usableCouponsResponse?.items ?? [];

  // Hydrate state from order details
  useEffect(() => {
    if (!orderDetails) return;
    const paymentInfor = (orderDetails as any)?.payment_infor ?? {};
    const normalizedAdditionalPaymentsFromPayments =
      normalizeEditablePaymentEntries((orderDetails as any)?.payments);
    const normalizedAdditionalPayments =
      normalizedAdditionalPaymentsFromPayments.length > 0
        ? normalizedAdditionalPaymentsFromPayments
        : normalizeEditablePaymentEntries(
            paymentInfor?.additional_payments ??
              (orderDetails as any)?.additional_payments ??
              [],
          );
    const voucherMoneyAppliedTotal = getVoucherMoneyAppliedTotal(
      orderDetails as Record<string, any>,
    );
    const persistedPaidTotal = Math.max(0, Number(orderDetails.paid_total || 0));
    const effectivePaidTotal = normalizedAdditionalPayments.length
      ? normalizedAdditionalPayments.reduce(
          (sum, payment) => sum + Math.max(0, Number(payment.amount || 0)),
          0,
        )
      : voucherMoneyAppliedTotal > 0
        ? Math.max(0, persistedPaidTotal - voucherMoneyAppliedTotal)
        : persistedPaidTotal;

    const services =
      orderDetails.services || (orderDetails as any)?.items || [];
    const items: OrderItem[] = services.map((item: any) => ({
      id: item.ref_id || item.id,
      orderDetailId: item.id,
      name: item.name_snapshot || item.name,
      price: item.unit_price,
      quantity: item.qty,
      type: normalizeOrderItemType(
        item.type ??
          item.service_type ??
          item.item_type ??
          item.order_item_type,
      ),
      discountAmount: item.discount_amount ?? undefined,
      discountPercent: item.discount_percent ?? undefined,
      code: item.code,
      serviceEmployeeId: item.service_employee_id,
      serviceEmployeeIds: item.service_employee_ids,
      serviceEmployeeName: item.service_employee_name,
      serviceEmployeeNames: item.service_employee_names,
      consultantId: item.consultant_employee_id,
      consultantName: item.consultant_name,
      salesId: item.sales_employee_id,
      salesName: item.sales_name,
      referralId: item.referrer_employee_id,
      referralName: item.referrer_name,
    }));

    hydrate({
      branch_id: orderDetails.branch_id,
      customer: {
        id: orderDetails.customer_id,
        name: orderDetails.full_name || customer?.full_name || "",
        phone_number: orderDetails.phone_number || customer?.phone_number || "",
        address: "",
        tier: "",
        points: 0,
        code: "",
        debt: 0,
      },
      order: {
        id: orderDetails.id,
        code: orderDetails.code,
        row_version: orderDetails.row_version || orderDetails.rowVersion,
        subtotal: orderDetails.subtotal,
        line_discount_total: orderDetails.line_discount_total,
        order_discount_total: orderDetails.order_discount_total,
        coupon_code: orderDetails.coupon_code || undefined,
        coupon_discount_total: orderDetails.coupon_discount_total ?? 0,
        tax_total: orderDetails.tax_total,
        fee_total: orderDetails.fee_total,
        grand_total: orderDetails.grand_total,
        paid_total: effectivePaidTotal,
        note: orderDetails.note,
        money_card_reduce: (orderDetails as any)?.money_card_reduce ?? 0,
      },
      items,
      voucher: [],
      voucher_infor: (orderDetails.voucher_infor as any) ?? {
        money: [],
        times: [],
        combo: [],
      },
      payments: {
        method:
          normalizePaymentMethodValue(
            paymentInfor?.method ?? (orderDetails as any)?.payment_method,
          ) ?? PaymentMethod.Cash,
        ref_code:
          (paymentInfor?.ref_code ?? (orderDetails as any)?.ref_code) || "",
        payment_status:
          paymentInfor?.payment_status ??
          (orderDetails as any).payment_status ??
          PaymentStatus.Unpaid,
        debt_status:
          paymentInfor?.debt_status ??
          (orderDetails as any).debt_status ??
          DebtStatus.No,
        receiver_branch_id: paymentInfor?.receiver_branch_id,
        receiver_branch_bank_account_id:
          paymentInfor?.receiver_branch_bank_account_id,
        receiver_bank_name: paymentInfor?.receiver_bank_name || "",
        receiver_account_number: paymentInfor?.receiver_account_number || "",
        receiver_account_name: paymentInfor?.receiver_account_name || "",
        transfer_at: paymentInfor?.transfer_at || "",
        additional_payments: normalizedAdditionalPayments,
      },
    });
    setInitialSnapshot(
          JSON.stringify({
        order: {
          id: orderDetails.id,
          code: orderDetails.code,
          row_version: orderDetails.row_version || orderDetails.rowVersion,
          subtotal: orderDetails.subtotal,
          line_discount_total: orderDetails.line_discount_total,
          order_discount_total: orderDetails.order_discount_total,
          coupon_code: orderDetails.coupon_code || undefined,
          coupon_discount_total: orderDetails.coupon_discount_total ?? 0,
          tax_total: orderDetails.tax_total,
          fee_total: orderDetails.fee_total,
          grand_total: orderDetails.grand_total,
          paid_total: effectivePaidTotal,
          note: orderDetails.note,
          money_card_reduce: (orderDetails as any)?.money_card_reduce ?? 0,
        },
        items,
        payments: {
          method:
            normalizePaymentMethodValue(
              paymentInfor?.method ?? (orderDetails as any)?.payment_method,
            ) ?? PaymentMethod.Cash,
          ref_code:
            (paymentInfor?.ref_code ?? (orderDetails as any)?.ref_code) || "",
          payment_status:
            paymentInfor?.payment_status ??
            (orderDetails as any).payment_status ??
            PaymentStatus.Unpaid,
          debt_status:
            paymentInfor?.debt_status ??
            (orderDetails as any).debt_status ??
            DebtStatus.No,
          receiver_branch_id: paymentInfor?.receiver_branch_id,
          receiver_branch_bank_account_id:
            paymentInfor?.receiver_branch_bank_account_id,
          receiver_bank_name: paymentInfor?.receiver_bank_name || "",
          receiver_account_number: paymentInfor?.receiver_account_number || "",
          receiver_account_name: paymentInfor?.receiver_account_name || "",
          transfer_at: paymentInfor?.transfer_at || "",
          additional_payments: normalizedAdditionalPayments,
        },
        voucher_infor: orderDetails.voucher_infor ?? {
          money: [],
          times: [],
          combo: [],
        },
      }),
    );
    setAdjustmentReason("");
    setIsForceAdjustment(false);
  }, [orderDetails, customer, hydrate]);

  useEffect(() => {
    if (!orderDetails) return;
    if (preferredPaymentMethod !== null) return;
    const method =
      (orderDetails as any)?.payment_method ??
      (orderDetails as any)?.payment_infor?.method ??
      state.payments.method ??
      PaymentMethod.Cash;
    if (typeof method === "number") {
      setPreferredPaymentMethod(method as PaymentMethod);
    }
  }, [orderDetails, preferredPaymentMethod, state.payments.method]);

  const pendingExistingItem = useMemo(() => {
    if (!pendingAddItem) return null;
    if (pendingAddItem.kind === "service") {
      return (
        state.items.find(
          (item) =>
            item.id === pendingAddItem.item.id &&
            item.type === OrderItemType.ServiceSession,
        ) || null
      );
    }
    if (pendingAddItem.kind === "product") {
      return (
        state.items.find(
          (item) =>
            item.id === pendingAddItem.item.id &&
            item.type === OrderItemType.Product,
        ) || null
      );
    }
    if (pendingAddItem.kind === "voucher") {
      return (
        state.items.find(
          (item) =>
            item.id === pendingAddItem.item.id &&
            item.type === OrderItemType.Voucher &&
            item.price > 0,
        ) || null
      );
    }
    return null;
  }, [pendingAddItem, state.items]);

  const pendingModalItem = useMemo<OrderItem | null>(() => {
    if (!pendingAddItem) return null;
    if (pendingExistingItem) {
      return {
        ...pendingExistingItem,
        quantity: pendingExistingItem.quantity + 1,
      };
    }
    if (pendingAddItem.kind === "service") {
      return {
        id: pendingAddItem.item.id,
        name: pendingAddItem.item.name,
        price: Number(pendingAddItem.item.sell_price),
        quantity: 1,
        type: OrderItemType.ServiceSession,
        code: pendingAddItem.item.code,
      };
    }
    if (pendingAddItem.kind === "product") {
      return {
        id: pendingAddItem.item.id,
        name: pendingAddItem.item.product_name,
        price: Number(pendingAddItem.item.sell_price),
        quantity: 1,
        type: OrderItemType.Product,
        code: pendingAddItem.item.product_code,
      };
    }
    if (pendingAddItem.kind === "voucher") {
      return {
        id: pendingAddItem.item.id,
        name: pendingAddItem.item.name,
        price: Number(pendingAddItem.item.price || 0),
        quantity: 1,
        type: OrderItemType.Voucher,
        code: pendingAddItem.item.code,
        voucherType: pendingAddItem.item.type,
      };
    }
    return null;
  }, [pendingAddItem, pendingExistingItem]);

  const handleAddService = (service: IServiceListItem) => {
    setIsCatalogOpen(false);
    setPendingAddItem({ kind: "service", item: service });
  };

  const handleAddProduct = (product: IProductListItem) => {
    setIsCatalogOpen(false);
    setPendingAddItem({ kind: "product", item: product });
  };

  const handleAddVoucherPurchase = (voucher: IVoucherItem) => {
    if (!state.customer.id) {
      toast.error("Vui lòng chọn khách hàng trước khi thêm thẻ mới.");
      return;
    }
    setIsCatalogOpen(false);
    setPendingAddItem({ kind: "voucher", item: voucher });
  };

  const handleConfirmAddItem = async (values: OrderItemEditValues) => {
    if (!pendingAddItem) return;
    const nextPrice = Number.isFinite(values.price)
      ? Math.max(0, Number(values.price))
      : pendingAddItem.kind === "service"
        ? Number(pendingAddItem.item.sell_price)
        : pendingAddItem.kind === "product"
          ? Number(pendingAddItem.item.sell_price)
          : Number(pendingAddItem.item.price || 0);

    const newItem: OrderItem = {
      id: pendingAddItem.item.id,
      name:
        pendingAddItem.kind === "service"
          ? pendingAddItem.item.name
          : pendingAddItem.kind === "product"
            ? pendingAddItem.item.product_name
            : pendingAddItem.item.name,
      price: nextPrice,
      quantity: values.quantity,
      type:
        pendingAddItem.kind === "service"
          ? OrderItemType.ServiceSession
          : pendingAddItem.kind === "product"
            ? OrderItemType.Product
            : OrderItemType.Voucher,
      code:
        pendingAddItem.kind === "service"
          ? pendingAddItem.item.code
          : pendingAddItem.kind === "product"
            ? pendingAddItem.item.product_code
            : pendingAddItem.item.code,
      voucherType:
        pendingAddItem.kind === "voucher" ? pendingAddItem.item.type : undefined,
      discountAmount: values.discountAmount,
      discountPercent: values.discountPercent,
      serviceEmployeeIds: values.serviceEmployeeIds,
      consultantId: values.consultantId,
      salesId: values.salesId,
      referralId: values.referralId,
    };

    if (pendingExistingItem) {
      itemUpdateById(pendingExistingItem.id, {
        price: nextPrice,
        quantity: values.quantity,
        discountAmount: values.discountAmount,
        discountPercent: values.discountPercent,
        serviceEmployeeIds: values.serviceEmployeeIds,
        serviceEmployeeId: values.serviceEmployeeId,
        serviceEmployeeNames: values.serviceEmployeeNames,
        serviceEmployeeName: values.serviceEmployeeName,
        consultantId: values.consultantId,
        consultantName: values.consultantName,
        salesId: values.salesId,
        salesName: values.salesName,
        referralId: values.referralId,
        referralName: values.referralName,
      });
    } else {
      itemAdd(newItem);
    }
    setPendingAddItem(null);
  };

  const handleEditItem = (item: OrderItem) => {
    setEditItem(item);
  };

  const handleConfirmEditItem = async (values: OrderItemEditValues) => {
    if (!editItem) return;
    const nextPrice =
      editItem.type === OrderItemType.Product ||
      editItem.type === OrderItemType.ServiceSession ||
      (editItem.type === OrderItemType.Voucher && editItem.price > 0)
        ? Number.isFinite(values.price)
          ? Math.max(0, Number(values.price))
          : editItem.price
        : editItem.price;

    itemUpdateById(editItem.id, {
      price: nextPrice,
      quantity: values.quantity,
      discountAmount: values.discountAmount,
      discountPercent: values.discountPercent,
      serviceEmployeeIds: values.serviceEmployeeIds,
      serviceEmployeeId: values.serviceEmployeeId,
      serviceEmployeeNames: values.serviceEmployeeNames,
      serviceEmployeeName: values.serviceEmployeeName,
      consultantId: values.consultantId,
      consultantName: values.consultantName,
      salesId: values.salesId,
      salesName: values.salesName,
      referralId: values.referralId,
      referralName: values.referralName,
    });
    setEditItem(null);
  };

  const handleRemoveItem = (item: OrderItem) => {
    itemRemoveById(item.id);
  };

  const openVoucherUsageModal = (
    kind: "times" | "combo",
    entryIndex: number,
    itemIndex?: number,
  ) => {
    const entry = state.voucher_infor[kind]?.[entryIndex];
    if (!entry) return;
    if (kind === "combo") {
      const totalQty = (entry.usage_items || []).reduce(
        (sum, item) => sum + (item.qty || 0),
        0,
      );
      setPendingVoucherUsage({
        kind,
        entryIndex,
        item: {
          id: entry.customer_voucher_id,
          name: entry.voucher_name || `Thẻ combo #${entry.customer_voucher_id}`,
          price: 0,
          quantity: totalQty || 1,
          type: OrderItemType.Voucher,
          voucherType: CardType.Combo,
          sourceVoucherId: entry.customer_voucher_id,
          sourceVoucherName: entry.voucher_name,
          sourceVoucherCode: entry.voucher_code,
        },
      });
      return;
    }
    const usageItems = entry.usage_items || [];
    const targetIndex =
      typeof itemIndex === "number"
        ? itemIndex
        : usageItems.findIndex((item) => !Number.isFinite(item.service_id));
    const usageItem =
      targetIndex >= 0 ? usageItems[targetIndex] : usageItems[0];
    const totalQty = usageItems.reduce(
      (sum, item) => sum + (item.qty || 0),
      0,
    );
    const serviceId = usageItem?.service_id;
    const fallbackId =
      typeof serviceId === "number" ? serviceId : entry.customer_voucher_id;
    setPendingVoucherUsage({
      kind,
      entryIndex,
      itemIndex: targetIndex >= 0 ? targetIndex : undefined,
      item: {
        id: fallbackId,
        name: entry.voucher_name || `Thẻ #${entry.customer_voucher_id}`,
        price: 0,
        quantity: totalQty || usageItem?.qty || 1,
        type: OrderItemType.Voucher,
        voucherType: CardType.ByUsageCount,
        sourceVoucherId: entry.customer_voucher_id,
        sourceServiceId: typeof serviceId === "number" ? serviceId : undefined,
        serviceEmployeeIds: usageItem?.service_employee_ids,
        serviceEmployeeId: usageItem?.service_employee_id,
        serviceEmployeeName: usageItem?.service_employee_name,
        serviceEmployeeNames: usageItem?.service_employee_names,
      },
    });
  };

  const handleConfirmVoucherUsage = (values: OrderItemEditValues) => {
    if (!pendingVoucherUsage) return;
    const { kind, entryIndex, itemIndex } = pendingVoucherUsage;
    const entries = state.voucher_infor[kind] || [];
    const nextEntries = entries.map((entry) => ({
      ...entry,
      usage_items: (entry.usage_items || []).map((item) => ({ ...item })),
    }));
    const entry = nextEntries[entryIndex];
    if (!entry) {
      setPendingVoucherUsage(null);
      return;
    }

    if (kind === "combo") {
      const normalizedComboItems =
        values.comboUsageItems
          ?.filter(
            (combo) =>
              Number.isFinite(combo.serviceId) &&
              Number.isFinite(combo.quantity),
          )
          .map((combo) => ({
            serviceId: combo.serviceId,
            quantity: Math.max(0, Math.floor(combo.quantity)),
            name: combo.name,
            serviceEmployeeIds:
              combo.serviceEmployeeIds?.length ? combo.serviceEmployeeIds : [],
            serviceEmployeeId:
              combo.serviceEmployeeIds?.length
                ? combo.serviceEmployeeIds[0]
                : combo.serviceEmployeeId,
            serviceEmployeeNames:
              combo.serviceEmployeeNames?.length ? combo.serviceEmployeeNames : [],
            serviceEmployeeName:
              combo.serviceEmployeeNames?.length
                ? combo.serviceEmployeeNames[0]
                : combo.serviceEmployeeName,
          })) ?? [];
      const usageMap = new Map<number, any>();
      (entry.usage_items || [])
        .filter((item) => Number.isFinite(item.service_id))
        .forEach((item) => {
          usageMap.set(item.service_id as number, { ...item });
        });
      normalizedComboItems.forEach((combo) => {
        if (combo.quantity <= 0) {
          usageMap.delete(combo.serviceId);
          return;
        }
        const existing = usageMap.get(combo.serviceId);
        const assignmentPatch = {
          service_employee_id:
            typeof combo.serviceEmployeeId === "number"
              ? combo.serviceEmployeeId
              : undefined,
          service_employee_ids: combo.serviceEmployeeIds,
          service_employee_name: combo.serviceEmployeeName || undefined,
          service_employee_names: combo.serviceEmployeeNames,
        };
        if (existing) {
          usageMap.set(combo.serviceId, {
            ...existing,
            qty: combo.quantity,
            service_name: combo.name || existing.service_name,
            ...assignmentPatch,
          });
          return;
        }
        usageMap.set(combo.serviceId, {
          service_id: combo.serviceId,
          qty: combo.quantity,
          service_name: combo.name || `Dịch vụ #${combo.serviceId}`,
          ...assignmentPatch,
        });
      });
      const usageItems = Array.from(usageMap.values());
      if (!usageItems.length) {
        nextEntries.splice(entryIndex, 1);
      } else {
        nextEntries[entryIndex] = { ...entry, usage_items: usageItems };
      }
      voucherInforPatch({ combo: nextEntries });
      setPendingVoucherUsage(null);
      return;
    }

    const rawValue = Number(values.quantity);
    if (!Number.isFinite(rawValue)) return;
    const quantity = Math.max(0, Math.floor(rawValue));
    const usageItems = entry.usage_items || [];
    const targetIndex =
      typeof itemIndex === "number"
        ? itemIndex
        : usageItems.findIndex((item) => !Number.isFinite(item.service_id));
    const usageItem =
      targetIndex >= 0 ? usageItems[targetIndex] : usageItems[0];

    const nextServiceEmployeeIds = values.serviceEmployeeIds?.length
      ? values.serviceEmployeeIds
      : [];
    const nextServiceEmployeeId = nextServiceEmployeeIds.length
      ? nextServiceEmployeeIds[0]
      : values.serviceEmployeeId;
    const nextUsageItem = {
      ...(usageItem || {}),
      qty: quantity,
      service_employee_id:
        typeof nextServiceEmployeeId === "number" ? nextServiceEmployeeId : undefined,
      service_employee_ids: nextServiceEmployeeIds,
      service_employee_name:
        values.serviceEmployeeNames?.[0] || values.serviceEmployeeName || undefined,
      service_employee_names: values.serviceEmployeeNames?.length
        ? values.serviceEmployeeNames
        : [],
    };

    let nextUsageItems: typeof usageItems;
    if (typeof itemIndex !== "number") {
      nextUsageItems = quantity > 0 ? [nextUsageItem] : [];
    } else if (quantity <= 0) {
      nextUsageItems =
        targetIndex >= 0
          ? usageItems.filter((_, idx) => idx !== targetIndex)
          : [];
    } else if (targetIndex >= 0) {
      nextUsageItems = usageItems.map((item, idx) =>
        idx === targetIndex ? nextUsageItem : item,
      );
    } else if (usageItems.length) {
      nextUsageItems = [nextUsageItem];
    } else {
      nextUsageItems = [nextUsageItem];
    }

    if (!nextUsageItems.length) {
      nextEntries.splice(entryIndex, 1);
    } else {
      nextEntries[entryIndex] = { ...entry, usage_items: nextUsageItems };
    }

    voucherInforPatch({ times: nextEntries });
    setPendingVoucherUsage(null);
  };

  const resolveItemRefId = (item: OrderItem) => {
    if (item.type === OrderItemType.Voucher && item.price === 0) {
      return item.sourceVoucherId ?? item.id;
    }
    return item.id;
  };

  const summarizeMoneyUsage = (entries: VoucherMoneyEntry[] | undefined) => {
    const map = new Map<number, number>();
    (entries || [])
      .filter((entry) => Number.isFinite(entry.customer_voucher_id))
      .forEach((entry) => {
        const id = entry.customer_voucher_id;
        const amount = Number(entry.amount || 0);
        map.set(id, (map.get(id) || 0) + amount);
      });
    return map;
  };

  const summarizeUsageCounts = (entries: VoucherUsageEntry[] | undefined) => {
    const map = new Map<number, number>();
    (entries || [])
      .filter((entry) => Number.isFinite(entry.customer_voucher_id))
      .forEach((entry) => {
        const total = (entry.usage_items || []).reduce(
          (sum, item) => sum + (item.qty || 0),
          0,
        );
        map.set(entry.customer_voucher_id, total);
      });
    return map;
  };

  const summarizeUsageByService = (entries: VoucherUsageEntry[] | undefined) => {
    const voucherMap = new Map<
      number,
      Map<number, { qty: number; serviceName?: string }>
    >();

    (entries || [])
      .filter((entry) => Number.isFinite(entry.customer_voucher_id))
      .forEach((entry) => {
        const voucherId = entry.customer_voucher_id;
        const serviceMap = voucherMap.get(voucherId) ?? new Map();

        (entry.usage_items || [])
          .filter((item) => Number.isFinite(item.service_id))
          .forEach((item) => {
            const serviceId = item.service_id as number;
            const current = serviceMap.get(serviceId) ?? {
              qty: 0,
              serviceName: item.service_name,
            };

            current.qty += item.qty || 0;
            current.serviceName = current.serviceName || item.service_name;
            serviceMap.set(serviceId, current);
          });

        voucherMap.set(voucherId, serviceMap);
      });

    return voucherMap;
  };

  const buildItemDeltas = (
    initialItems: OrderItem[],
    currentItems: OrderItem[],
  ): IOrderAdjustmentItemDelta[] => {
    const deltas: IOrderAdjustmentItemDelta[] = [];
    const currentByDetailId = new Map<number, OrderItem>();
    const currentWithoutDetail: OrderItem[] = [];

    currentItems.forEach((item) => {
      if (typeof item.orderDetailId === "number") {
        currentByDetailId.set(item.orderDetailId, item);
      } else {
        currentWithoutDetail.push(item);
      }
    });

    initialItems.forEach((initial) => {
      const detailId = initial.orderDetailId;
      const current =
        typeof detailId === "number" ? currentByDetailId.get(detailId) : null;
      const oldQty = initial.quantity ?? 0;
      const newQty = current?.quantity ?? 0;
      const oldUnitPrice = initial.price ?? 0;
      const newUnitPrice = current?.price ?? oldUnitPrice;

      if (
        oldQty !== newQty ||
        (Number.isFinite(oldUnitPrice) && Number.isFinite(newUnitPrice) && oldUnitPrice !== newUnitPrice)
      ) {
        deltas.push({
          ...(typeof detailId === "number" ? { orderItemId: detailId } : {}),
          type: initial.type,
          refId: resolveItemRefId(initial),
          itemName: current?.name || initial.name,
          oldQty,
          newQty,
          ...(Number.isFinite(oldUnitPrice) ? { oldUnitPrice } : {}),
          ...(Number.isFinite(newUnitPrice) ? { newUnitPrice } : {}),
        });
      }

      if (typeof detailId === "number") {
        currentByDetailId.delete(detailId);
      }
    });

    const newItems = [
      ...currentWithoutDetail,
      ...Array.from(currentByDetailId.values()),
    ];
    newItems.forEach((item) => {
      const newQty = item.quantity ?? 0;
      if (newQty === 0) return;
      const newUnitPrice = item.price ?? 0;
      deltas.push({
        type: item.type,
        refId: resolveItemRefId(item),
        itemName: item.name,
        oldQty: 0,
        newQty,
        ...(Number.isFinite(newUnitPrice) ? { newUnitPrice } : {}),
      });
    });

    return deltas;
  };

  const buildVoucherDeltas = (
    initialInfo: {
      money?: VoucherMoneyEntry[];
      times?: VoucherUsageEntry[];
      combo?: VoucherUsageEntry[];
    },
    currentInfo: {
      money?: VoucherMoneyEntry[];
      times?: VoucherUsageEntry[];
      combo?: VoucherUsageEntry[];
    },
  ): IOrderAdjustmentVoucherDelta[] => {
    const deltas: IOrderAdjustmentVoucherDelta[] = [];
    const resolveVoucherName = (
      entries: Array<VoucherMoneyEntry | VoucherUsageEntry> | undefined,
      customerVoucherId: number,
    ) =>
      entries?.find((entry) => entry.customer_voucher_id === customerVoucherId)?.voucher_name ||
      entries?.find((entry) => entry.customer_voucher_id === customerVoucherId)?.voucher_code;
    const initialMoney = summarizeMoneyUsage(initialInfo.money);
    const currentMoney = summarizeMoneyUsage(currentInfo.money);
    const initialTimes = summarizeUsageCounts(initialInfo.times);
    const currentTimes = summarizeUsageCounts(currentInfo.times);
    const initialCombo = summarizeUsageByService(initialInfo.combo);
    const currentCombo = summarizeUsageByService(currentInfo.combo);

    const pushMoneyDelta = (id: number, oldAmount: number, newAmount: number) => {
      if (oldAmount === newAmount) return;
      deltas.push({
        customerVoucherId: id,
        voucherType: "money",
        voucherName:
          resolveVoucherName(currentInfo.money, id) || resolveVoucherName(initialInfo.money, id),
        oldAmountUsed: oldAmount,
        newAmountUsed: newAmount,
        useBalance: true,
      });
    };

    const pushUsesDelta = (
      id: number,
      voucherType: "times" | "combo",
      oldUses: number,
      newUses: number,
    ) => {
      if (oldUses === newUses) return;
      deltas.push({
        customerVoucherId: id,
        voucherType,
        voucherName:
          resolveVoucherName(currentInfo[voucherType], id) ||
          resolveVoucherName(initialInfo[voucherType], id),
        oldUses,
        newUses,
      });
    };

    const moneyIds = new Set([
      ...Array.from(initialMoney.keys()),
      ...Array.from(currentMoney.keys()),
    ]);
    moneyIds.forEach((id) =>
      pushMoneyDelta(id, initialMoney.get(id) || 0, currentMoney.get(id) || 0),
    );

    const timesIds = new Set([
      ...Array.from(initialTimes.keys()),
      ...Array.from(currentTimes.keys()),
    ]);
    timesIds.forEach((id) =>
      pushUsesDelta(id, "times", initialTimes.get(id) || 0, currentTimes.get(id) || 0),
    );

    const comboIds = new Set([
      ...Array.from(initialCombo.keys()),
      ...Array.from(currentCombo.keys()),
    ]);
    comboIds.forEach((id) => {
      const initialServiceMap = initialCombo.get(id) ?? new Map();
      const currentServiceMap = currentCombo.get(id) ?? new Map();
      const serviceIds = new Set([
        ...Array.from(initialServiceMap.keys()),
        ...Array.from(currentServiceMap.keys()),
      ]);

      const serviceDeltas: IOrderAdjustmentVoucherServiceDelta[] = [];
      let oldUses = 0;
      let newUses = 0;

      serviceIds.forEach((serviceId) => {
        const oldQty = initialServiceMap.get(serviceId)?.qty || 0;
        const newQty = currentServiceMap.get(serviceId)?.qty || 0;
        const serviceName =
          currentServiceMap.get(serviceId)?.serviceName ||
          initialServiceMap.get(serviceId)?.serviceName;

        oldUses += oldQty;
        newUses += newQty;

        if (oldQty === newQty) return;

        serviceDeltas.push({
          serviceId,
          oldQty,
          newQty,
          ...(serviceName ? { serviceName } : {}),
        });
      });

      if (serviceDeltas.length === 0) return;

      deltas.push({
        customerVoucherId: id,
        voucherType: "combo",
        voucherName:
          resolveVoucherName(currentInfo.combo, id) || resolveVoucherName(initialInfo.combo, id),
        oldUses,
        newUses,
        serviceDeltas,
      });
    });

    return deltas;
  };

  const submitOrderAdjustment = async (): Promise<boolean> => {
    if (!orderDetails) return false;

    let snapshot: any = null;
    try {
      snapshot = initialSnapshot ? JSON.parse(initialSnapshot) : null;
    } catch {
      snapshot = null;
    }
    const rowVersion =
      snapshot?.order?.row_version ||
      snapshot?.order?.rowVersion ||
      state.order.row_version ||
      orderDetails.row_version ||
      orderDetails.rowVersion ||
      (orderDetails as any)?.order?.row_version ||
      (orderDetails as any)?.order?.rowVersion ||
      (orderDetails as any)?.data?.row_version ||
      (orderDetails as any)?.data?.rowVersion;
    if (!rowVersion) {
      toast.error("Không tìm thấy RowVersion cho đơn hàng.");
      return false;
    }
    if (!adjustmentReason.trim()) {
      toast.error("Vui lòng nhập lý do điều chỉnh.");
      return false;
    }

    setAdjustmentResult(null);

    const initialItems: OrderItem[] = Array.isArray(snapshot?.items)
      ? snapshot.items
      : [];
    const initialVoucherInfor =
      snapshot?.voucher_infor ?? { money: [], times: [], combo: [] };
    const initialPaymentsSnapshot =
      (snapshot?.payments as Record<string, any> | undefined) ?? {};

    const itemDeltas = buildItemDeltas(initialItems, state.items);
    const voucherDeltas = buildVoucherDeltas(
      initialVoucherInfor,
      state.voucher_infor,
    );
    const currentApiState = transformOrderDataToApiFormat(state);
    const currentVoucherInfor = normalizeVoucherInforForComparison(
      currentApiState.voucher_infor,
    );
    const normalizedInitialVoucherInfor =
      normalizeVoucherInforForComparison(initialVoucherInfor);
    const currentAdditionalPayments = normalizeEditablePaymentEntries(
      state.payments.additional_payments || [],
    );
    const initialAdditionalPayments = normalizeEditablePaymentEntries(
      initialPaymentsSnapshot.additional_payments || [],
    );
    const currentPaymentInfor = normalizePaymentInforForComparison(
      currentApiState.payment_infor as Record<string, any> | undefined,
    );
    const initialPaymentInfor = normalizePaymentInforForComparison(
      initialPaymentsSnapshot,
    );
    const currentPaidTotal = currentAdditionalPayments.length
      ? currentAdditionalPayments.reduce(
          (sum, payment) => sum + Math.max(0, Number(payment.amount || 0)),
          0,
        )
      : Math.max(0, Number(state.order.paid_total || 0));
    const initialPaidTotal = Math.max(
      0,
      Number(snapshot?.order?.paid_total || 0),
    );
    const voucherSnapshotChanged =
      JSON.stringify(currentVoucherInfor ?? null) !==
      JSON.stringify(normalizedInitialVoucherInfor ?? null);
    const paymentRowsChanged =
      JSON.stringify(currentAdditionalPayments) !==
      JSON.stringify(initialAdditionalPayments);
    const paymentInfoChanged =
      JSON.stringify(currentPaymentInfor) !== JSON.stringify(initialPaymentInfor);
    const paidTotalChanged = Math.abs(currentPaidTotal - initialPaidTotal) > 0.01;
    const initialGrandTotal =
      typeof snapshot?.order?.grand_total === "number"
        ? snapshot.order.grand_total
        : state.order.grand_total;
    const newGrandTotal =
      typeof state.order.grand_total === "number"
        ? state.order.grand_total
        : initialGrandTotal;
    const summaryItems = buildOrderAdjustmentSummaryItems({
      itemDeltas,
      voucherDeltas,
      initialGrandTotal,
      newGrandTotal,
      initialPaidTotal,
      newPaidTotal: currentPaidTotal,
      isForced: canForceAdjustment && isForceAdjustment,
    });
    const metadataJson = buildOrderAdjustmentMetadataJson(summaryItems);
    const adjustmentType = inferOrderAdjustmentType({
      itemDeltas,
      voucherDeltas,
      initialGrandTotal,
      newGrandTotal,
      initialPaidTotal,
      newPaidTotal: currentPaidTotal,
    });
    const originalValue = JSON.stringify({
      grandTotal: initialGrandTotal,
      paidTotal: initialPaidTotal,
      itemCount: initialItems.length,
    });
    const newValue = JSON.stringify({
      grandTotal: newGrandTotal,
      paidTotal: currentPaidTotal,
      itemCount: state.items.length,
    });

    if (
      itemDeltas.length === 0 &&
      voucherDeltas.length === 0 &&
      newGrandTotal === initialGrandTotal &&
      !voucherSnapshotChanged &&
      !paymentRowsChanged &&
      !paymentInfoChanged &&
      !paidTotalChanged
    ) {
      toast.error("Không có thay đổi để điều chỉnh.");
      return false;
    }

    const payload: IOrderAdjustmentRequest = {
      reason: adjustmentReason.trim(),
      orderRowVersion: rowVersion,
      adjustmentType,
      originalValue,
      newValue,
      ...(metadataJson ? { metadataJson } : {}),
      ...(itemDeltas.length ? { itemDeltas } : {}),
      ...(voucherDeltas.length ? { voucherDeltas } : {}),
      ...(voucherSnapshotChanged || voucherDeltas.length
        ? {
            voucherInfor: currentVoucherInfor ?? {
              money: [],
              times: [],
              combo: [],
            },
          }
        : {}),
      ...(typeof newGrandTotal === "number" ? { newGrandTotal } : {}),
      ...(paymentRowsChanged || paymentInfoChanged || paidTotalChanged
        ? {
            newPaidTotal: currentPaidTotal,
            paymentInfor: currentPaymentInfor,
            additionalPayments: currentAdditionalPayments,
          }
        : {}),
      ...(typeof preferredPaymentMethod === "number"
        ? { preferredPaymentMethod }
        : {}),
      ...(canForceAdjustment && isForceAdjustment ? { isForced: true } : {}),
    };

    const payloadToSend = toSnakeCasePayload(
      payload,
    ) as IOrderAdjustmentRequest;

    try {
      const response = (await adjustOrder({
        id: orderId,
        data: payloadToSend,
      })) as any;
      const isSuccess = response?.is_success;
      if (isSuccess === false) {
        toast.error(
          response?.error_message ||
            response?.message ||
            "Điều chỉnh đơn hàng thất bại!",
        );
        return false;
      }

      const result = response?.items ?? response?.data ?? response;
      setAdjustmentResult({
        status: result?.status ?? result?.Status ?? null,
        warning: result?.warning ?? result?.Warning ?? null,
        errorCode: result?.error_code ?? result?.errorCode ?? null,
        approvedBy: result?.approved_by ?? result?.approvedBy ?? null,
        approvedAt: result?.approved_at ?? result?.approvedAt ?? null,
      });
      const warningText = result?.warning ?? result?.Warning;
      if (warningText) {
        toast.warning(warningText);
      }
      toast.success("Điều chỉnh đơn hàng thành công!");
      await invalidateAffectedCustomerQueries();
      return true;
    } catch (error: any) {
      toast.error(
        error?.response?.data?.error_message ||
          error?.response?.data?.message ||
          error?.message ||
          "Điều chỉnh đơn hàng thất bại!",
      );
      return false;
    }
  };

  const toSnakeCasePayload = (input: unknown): unknown => {
    if (Array.isArray(input)) {
      return input.map((value) => toSnakeCasePayload(value));
    }
    if (input && typeof input === "object") {
      return Object.entries(input).reduce<Record<string, unknown>>(
        (acc, [key, value]) => {
          const snakeKey = key.replace(/([A-Z])/g, "_$1").toLowerCase();
          acc[snakeKey] = toSnakeCasePayload(value);
          return acc;
        },
        {},
      );
    }
    return input;
  };

  const handleSaveOrder = async () => {
    if (!orderDetails) return;

    if (!hasUnsavedChanges) {
      toast.error(
        isAdjustmentMode
          ? "Không có thay đổi để điều chỉnh."
          : "Không có thay đổi để lưu.",
      );
      return;
    }

    if (isAdjustmentMode) {
      setIsAdjustmentModalOpen(true);
      return;
    }

    setIsSaving(true);
    try {
      const normalizedAdditionalPayments =
        state.payments.additional_payments?.map((payment) => {
          if (!requiresReceiverAccount(payment.method)) {
            return {
              method: payment.method,
              amount: payment.amount || 0,
              ref_code: payment.ref_code || "",
            };
          }
          const transferMeta = buildTransferMeta(payment.method, payment);
          if (!hasValidTransferSnapshot(transferMeta)) {
            throw new Error(
              "TRANSFER_META_MISSING:additional_payment",
            );
          }
          return {
            method: payment.method,
            amount: payment.amount || 0,
            ref_code: payment.ref_code || "",
            ...transferMeta,
          };
        }) ?? [];
      const paidFromAdditionalPayments = normalizedAdditionalPayments.reduce(
        (sum, payment) => sum + Math.max(0, Number(payment.amount || 0)),
        0,
      );
      const effectivePaid = normalizedAdditionalPayments.length
        ? paidFromAdditionalPayments
        : Math.max(0, state.order.paid_total || 0);
      const payload = transformOrderDataToApiFormat(state);
      payload.order_infor.paid_total = effectivePaid;
      if (effectivePaid > 0 || computedDebtStatus === DebtStatus.Yes) {
        const transferMeta = buildTransferMeta(
          state.payments.method,
          state.payments,
        );
        if (
          requiresReceiverAccount(state.payments.method) &&
          effectivePaid > 0 &&
          !hasValidTransferSnapshot(transferMeta)
        ) {
          toast.error(
            "Chuyển khoản/quẹt thẻ cần chọn tài khoản nhận và đủ thông tin ngân hàng.",
          );
          return;
        }
        payload.payment_infor = {
          method: state.payments.method,
          ref_code: state.payments.ref_code || "string",
          payment_status: computedPaymentStatus,
          debt_status: computedDebtStatus,
          ...(requiresReceiverAccount(state.payments.method)
            ? transferMeta
            : {}),
        };
      }

      await updateOrder({
        id: orderId,
        data: {
          ...payload,
          order_infor: {
            ...payload.order_infor,
            note: state.order.note ?? null,
            ...(state.order.row_version
              ? { row_version: state.order.row_version }
              : {}),
          },
          ...(payload.voucher_infor
            ? { voucher_infor: payload.voucher_infor }
            : {}),
          ...(normalizedAdditionalPayments.length
            ? { additional_payments: normalizedAdditionalPayments }
            : effectivePaid > 0
              ? {
                  additional_payments: [
                    {
                      method: state.payments.method,
                      amount: effectivePaid,
                      ref_code: state.payments.ref_code || undefined,
                      ...(requiresReceiverAccount(state.payments.method)
                        ? buildTransferMeta(
                            state.payments.method,
                            state.payments,
                          )
                        : {}),
                    },
                  ],
                }
              : {}),
        },
      });

      setInitialSnapshot(currentSnapshot);
      await invalidateAffectedCustomerQueries();
      toast.success("Cập nhật đơn hàng thành công!");
      router.push("/orders");
    } catch (error: any) {
      if (error?.message === "TRANSFER_META_MISSING:additional_payment") {
        toast.error(
          "Có dòng chuyển khoản/quẹt thẻ chưa chọn tài khoản nhận hoặc thiếu thông tin ngân hàng.",
        );
        return;
      }
      const fallbackMessage = "Cập nhật đơn hàng thất bại!";
      toast.error(
        error?.response?.data?.error_message ||
          error?.message ||
          fallbackMessage,
      );
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    if (paymentConfirmTick === 0) return;
    void handleSaveOrder();
  }, [paymentConfirmTick]);

  const handleConfirmOrderUpdate = () => {
    if (isAdjustmentMode) {
      setAdjustmentResult(null);
      setIsAdjustmentModalOpen(true);
      return;
    }

    setPaymentConfirmTick((current) => current + 1);
  };

  // Card usage handlers
  const handleVoucherMoneyChange = (
    index: number,
    key: keyof VoucherMoneyEntry,
    value: number | string,
  ) => {
    const money = state.voucher_infor.money.slice();
    money[index] = { ...money[index], [key]: value };
    voucherInforPatch({ money });
  };

  const handleRemoveVoucherMoney = (index: number) => {
    voucherInforPatch({
      money: state.voucher_infor.money.filter((_, idx) => idx !== index),
    });
  };

  const openMoneyModal = (mode: "add" | "edit", index?: number) => {
    if (mode === "edit" && typeof index === "number") {
      const entry = state.voucher_infor.money[index];
      if (!entry) return;
      setMoneyModalState({
        open: true,
        mode,
        index,
        customerVoucherId: entry.customer_voucher_id || 0,
        amount: entry.amount || 0,
      });
      return;
    }
    setMoneyModalState({
      open: true,
      mode: "add",
      customerVoucherId: 0,
      amount: 0,
    });
  };

  const handleSaveMoneyModal = () => {
    const customerVoucherId = Math.max(0, Math.floor(moneyModalState.customerVoucherId || 0));
    const amount = Math.max(0, moneyModalState.amount || 0);
    const selectedVoucher = purchasedBalanceCards.find(
      (voucher) => voucher.id === customerVoucherId,
    );
    if (!customerVoucherId) {
      toast.error("Vui lòng chọn thẻ tiền.");
      return;
    }
    if (!selectedVoucher) {
      toast.error("Không tìm thấy thẻ tiền của khách.");
      return;
    }
    if (moneyModalState.mode === "add") {
      voucherInforPatch({
        money: [
          ...(state.voucher_infor.money || []),
          {
            customer_voucher_id: customerVoucherId,
            row_version: selectedVoucher.row_version || selectedVoucher.rowVersion,
            voucher_name: selectedVoucher.voucher_name,
            voucher_code: selectedVoucher.code || undefined,
            amount,
          },
        ],
      });
    } else if (typeof moneyModalState.index === "number") {
      const money = state.voucher_infor.money.slice();
      money[moneyModalState.index] = {
        ...money[moneyModalState.index],
        customer_voucher_id: customerVoucherId,
        row_version: selectedVoucher.row_version || selectedVoucher.rowVersion,
        voucher_name: selectedVoucher.voucher_name,
        voucher_code: selectedVoucher.code || undefined,
        amount,
      };
      voucherInforPatch({ money });
    }
    setMoneyModalState((prev) => ({ ...prev, open: false }));
  };

  const handleUsageEntryChange = (
    kind: "times" | "combo",
    index: number,
    patch: Partial<VoucherUsageEntry>,
  ) => {
    const current = state.voucher_infor[kind] || [];
    const next = current.map((entry, idx) =>
      idx === index ? { ...entry, ...patch } : entry,
    );
    voucherInforPatch({ [kind]: next });
  };

  const handleUsageItemChange = (
    kind: "times" | "combo",
    entryIndex: number,
    itemIndex: number,
    patch: Partial<VoucherUsageEntry["usage_items"][number]>,
  ) => {
    const current = state.voucher_infor[kind] || [];
    const next = current.map((entry, idx) => {
      if (idx !== entryIndex) return entry;
      const usage_items = (entry.usage_items || []).map((item, i) =>
        i === itemIndex ? { ...item, ...patch } : item,
      );
      return { ...entry, usage_items };
    });
    voucherInforPatch({ [kind]: next });
  };

  const handleRemoveUsageEntry = (kind: "times" | "combo", index: number) => {
    const current = state.voucher_infor[kind] || [];
    voucherInforPatch({ [kind]: current.filter((_, idx) => idx !== index) });
  };

  const handleAddUsageEntry = (kind: "times" | "combo") => {
    const current = state.voucher_infor[kind] || [];
    voucherInforPatch({
      [kind]: [
        ...current,
        {
          customer_voucher_id: 0,
          row_version: "",
          usage_items: [{ service_id: 0, qty: 1 }],
        },
      ],
    });
  };

  const handleRemoveUsageItem = (
    kind: "times" | "combo",
    entryIndex: number,
    itemIndex: number,
  ) => {
    const current = state.voucher_infor[kind] || [];
    const next = current.map((entry, idx) => {
      if (idx !== entryIndex) return entry;
      return {
        ...entry,
        usage_items: entry.usage_items.filter((_, i) => i !== itemIndex),
      };
    });
    voucherInforPatch({ [kind]: next });
  };

  const handleAddUsageItem = (kind: "times" | "combo", entryIndex: number) => {
    const current = state.voucher_infor[kind] || [];
    const next = current.map((entry, idx) => {
      if (idx !== entryIndex) return entry;
      return {
        ...entry,
        usage_items: [...entry.usage_items, { service_id: 0, qty: 1 }],
      };
    });
    voucherInforPatch({ [kind]: next });
  };

  // Coupon handlers
  const handleApplyCoupon = (code: string) => {
    const coupon = usableCoupons.find(
      (c) => c.code?.toUpperCase() === code.toUpperCase(),
    );
    if (coupon) {
      const conditions = coupon.promotion_conditions || [];
      const subtotalAfterLineDiscount = Math.max(
        0,
        (state.order.subtotal || 0) - (state.order.line_discount_total || 0),
      );
      const sortedConditions = conditions
        .slice()
        .sort((a: any, b: any) => (a.from_price || 0) - (b.from_price || 0));
      const eligibleCondition = sortedConditions
        .filter((c: any) => (c.from_price || 0) <= subtotalAfterLineDiscount)
        .pop();

      let discountAmount = 0;
      if (eligibleCondition) {
        const discountType = eligibleCondition.type ?? coupon.discount_type;
        const discountValue =
          eligibleCondition.value ?? coupon.discount_value ?? 0;
        if (discountType === 1) {
          discountAmount = Math.round(
            (subtotalAfterLineDiscount * discountValue) / 100,
          );
        } else {
          discountAmount = discountValue;
        }
      }

      orderPatch({
        coupon_code: code,
        coupon_discount_total: discountAmount,
      });
      toast.success(`Đã áp dụng mã coupon: ${code}`);
    } else {
      toast.error("Mã coupon không hợp lệ hoặc không đủ điều kiện");
    }
  };

  const handleRemoveCoupon = () => {
    orderPatch({
      coupon_code: "",
      coupon_discount_total: 0,
    });
  };

  // Service Cards modal handler
  const handleServiceCardsAddToOrder = useCallback(
    (payload: any) => {
      const { selectedCards } = payload;
      if (!selectedCards?.length) return;

      const timesEntries: VoucherUsageEntry[] = [];
      const comboEntries: VoucherUsageEntry[] = [];

      selectedCards.forEach((card: any) => {
        if (card.type === CardType.ByUsageCount) {
          const existingEntryIndex = timesEntries.findIndex(
            (e) => e.customer_voucher_id === card.customerVoucherId,
          );
          const usageItem = {
            service_id: card.serviceId,
            qty: card.quantity || 1,
            service_employee_ids: card.employeeIds || [],
            service_name: card.serviceName || card.name,
          };

          if (existingEntryIndex >= 0) {
            timesEntries[existingEntryIndex].usage_items.push(usageItem);
          } else {
            timesEntries.push({
              customer_voucher_id: card.customerVoucherId,
              row_version: card.row_version,
              voucher_name: card.sourceVoucherName || card.name,
              voucher_code: card.sourceVoucherCode || card.code,
              usage_items: [usageItem],
            });
          }
        } else if (card.type === CardType.Combo) {
          const existingEntryIndex = comboEntries.findIndex(
            (e) => e.customer_voucher_id === card.customerVoucherId,
          );
          const usageItem = {
            service_id: card.serviceId,
            qty: card.quantity || 1,
            service_employee_ids: card.employeeIds || [],
            service_name: card.serviceName || card.name,
          };

          if (existingEntryIndex >= 0) {
            comboEntries[existingEntryIndex].usage_items.push(usageItem);
          } else {
            comboEntries.push({
              customer_voucher_id: card.customerVoucherId,
              row_version: card.row_version,
              voucher_name: card.sourceVoucherName || card.name,
              voucher_code: card.sourceVoucherCode || card.code,
              usage_items: [usageItem],
            });
          }
        }
      });

      voucherInforPatch({
        times: [...state.voucher_infor.times, ...timesEntries],
        combo: [...state.voucher_infor.combo, ...comboEntries],
      });

      setIsServiceCardsOpen(false);
      toast.success("Đã thêm thẻ dịch vụ vào đơn hàng");
    },
    [state.voucher_infor.times, state.voucher_infor.combo, voucherInforPatch],
  );

  const getVoucherTypeLabel = (
    type: number,
    fallback?: string | null,
  ) => {
    if (type === CardType.ByUsageCount) return "Thẻ liệu trình";
    if (type === CardType.Combo) return "Thẻ combo";
    if (type === CardType.ByAmount) return "Thẻ tiền";
    return fallback || "Thẻ";
  };

  const getPurchasedCardRemainingLabel = (voucher: IUsedVoucher) => {
    if (voucher.type === CardType.Combo) {
      const totalQuantity =
        voucher.services?.reduce(
          (sum, service) =>
            sum + (service.initial_quantity ?? service.quantity ?? 0),
          0,
        ) ?? 0;
      const remainingQuantity =
        voucher.services?.reduce(
          (sum, service) =>
            sum + (service.remaining_quantity ?? service.quantity ?? 0),
          0,
        ) ?? 0;
      return totalQuantity > 0
        ? `${remainingQuantity}/${totalQuantity} buổi`
        : `${voucher.combo_items?.length || voucher.services?.length || 0} mục`;
    }

    if (
      voucher.type === CardType.ByAmount ||
      String(voucher.type_name || "").toLowerCase().includes("tiền")
    ) {
      return formatCurrencyVND(Number(voucher.remaining_balance || 0));
    }

    return `${getVoucherRemainingUses(voucher)} lần`;
  };

  const getAvailableCardQuotaLabel = (voucher: IVoucherItem) => {
    if (voucher.type === CardType.Combo) {
      return `${voucher.combo_items?.length || voucher.services?.length || 0} mục`;
    }

    if (voucher.type === CardType.ByAmount) {
      return formatCurrencyVND(Number(voucher.amount || 0));
    }

    return `${getVoucherInitialUses(voucher)} lần`;
  };

  const getStatusBadge = (status: number) => {
    switch (status) {
      case OrderStatus.Completed:
        return (
          <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-emerald-200">
            <CheckCircle className="w-3 h-3 mr-1" />
            Hoàn thành
          </Badge>
        );
      case OrderStatus.Processing:
        return (
          <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-amber-200">
            <Clock className="w-3 h-3 mr-1" />
            Đang thực hiện
          </Badge>
        );
      case OrderStatus.Canceled:
        return (
          <Badge className="bg-red-100 text-red-700 hover:bg-red-100 border-red-200">
            <X className="w-3 h-3 mr-1" />
            Đã hủy
          </Badge>
        );
      case OrderStatus.Pending:
        return (
          <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100 border-blue-200">
            <DollarSign className="w-3 h-3 mr-1" />
            Chưa thanh toán
          </Badge>
        );
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("vi-VN").format(amount) + " ₫";
  };

  const formatEmployeeList = (names: string[]) => {
    const list = names.map((name) => name.trim()).filter(Boolean);
    if (!list.length) return "";
    if (list.length === 1) return list[0];
    if (list.length === 2) return `${list[0]} và ${list[1]}`;
    return `${list.slice(0, -1).join(", ")} và ${list[list.length - 1]}`;
  };

  const getInitials = (name?: string | null) => {
    const safe = (name ?? "").trim();
    if (!safe) return "?";
    return safe
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((n) => n[0])
      .join("")
      .toUpperCase();
  };

  const paymentMethods = [
    { value: PaymentMethod.Cash, label: "Tiền mặt", icon: Banknote },
    { value: PaymentMethod.CreditCard, label: "Quẹt thẻ", icon: CreditCard },
    {
      value: PaymentMethod.BankTransfer,
      label: "Chuyển khoản",
      icon: Building2,
    },
    { value: PaymentMethod.DigitalWallet, label: "Ví điện tử", icon: Wallet },
    { value: PaymentMethod.Multiple, label: "Nhiều hình thức", icon: Wallet },
  ];

  const buildTransferMeta = useCallback(
    (
      method: PaymentMethod,
      source?: {
        receiver_branch_id?: number;
        receiver_branch_bank_account_id?: number;
        receiver_bank_name?: string;
        receiver_account_number?: string;
        receiver_account_name?: string;
        transfer_at?: string;
      },
    ): TransferMeta => {
      if (!requiresReceiverAccount(method)) return {};
      const account =
        receiverBankAccounts.find(
          (entry) =>
            entry.id === source?.receiver_branch_bank_account_id,
        ) || defaultReceiverBankAccount;
      return {
        receiver_branch_id: source?.receiver_branch_id || receiverBranchId,
        receiver_branch_bank_account_id: account?.id,
        receiver_bank_name: source?.receiver_bank_name || account?.bank_name,
        receiver_account_number:
          source?.receiver_account_number || account?.account_number,
        receiver_account_name:
          source?.receiver_account_name || account?.account_name,
        transfer_at: source?.transfer_at || new Date().toISOString(),
      };
    },
    [defaultReceiverBankAccount, receiverBankAccounts, receiverBranchId],
  );

  const moneyCardReduce = state.voucher_infor.money.reduce(
    (sum, entry) => sum + (entry.amount || 0),
    0,
  );
  const grandTotalAfterCards = Math.max(
    0,
    (state.order.grand_total || 0) - moneyCardReduce,
  );
  const paidTotal = state.order.paid_total || 0;
  const editablePayments = state.payments.additional_payments || [];
  const hasEditablePaymentRows = editablePayments.length > 0;
  const hasSingleEditablePaymentRow = editablePayments.length === 1;
  const canEditPaidTotalDirectly = editablePayments.length <= 1;

  const paymentSummary = useMemo(() => {
    if (!editablePayments.length && paidTotal > 0) {
      return [
        {
          label:
            paymentMethods.find((m) => m.value === state.payments.method)
              ?.label || "Thanh toán",
          amount: paidTotal,
        },
      ];
    }
    const grouped = new Map<string, number>();
    editablePayments.forEach((entry) => {
      const label =
        paymentMethods.find((m) => m.value === entry.method)?.label || "Khác";
      grouped.set(label, (grouped.get(label) || 0) + (entry.amount || 0));
    });
    return Array.from(grouped.entries()).map(([label, amount]) => ({
      label,
      amount,
    }));
  }, [
    editablePayments,
    paidTotal,
    state.payments.method,
    paymentMethods,
  ]);

  const paymentEnteredTotal = useMemo(
    () =>
      editablePayments.reduce(
        (sum, entry) => sum + Math.max(0, Number(entry.amount || 0)),
        0,
      ),
    [editablePayments],
  );

  const paymentHistory = useMemo(() => {
    const snapshotRaw =
      (orderDetails as any)?.payment_breakdown_snapshot ??
      (orderDetails as any)?.paymentBreakdownSnapshot ??
      null;
    const paymentBreakdownSnapshot = (() => {
      if (!snapshotRaw) return [];
      if (Array.isArray(snapshotRaw)) return snapshotRaw;
      if (typeof snapshotRaw === "string") {
        try {
          const parsed = JSON.parse(snapshotRaw);
          return Array.isArray(parsed) ? parsed : [];
        } catch {
          return [];
        }
      }
      return [];
    })();

    const rawInfo =
      (orderDetails as any)?.payment_info ??
      (orderDetails as any)?.paymentInfo ??
      [];
    const infoList = Array.isArray(rawInfo) ? rawInfo : [];

    const rawPayments = paymentBreakdownSnapshot.length
      ? paymentBreakdownSnapshot
      : ((orderDetails as any)?.payments ??
        (orderDetails as any)?.payment_infor?.additional_payments ??
        (orderDetails as any)?.payment_infor?.payments ??
        (orderDetails as any)?.additional_payments ??
        infoList);

    if (!Array.isArray(rawPayments) || rawPayments.length === 0) return [];

    return rawPayments
      .map((payment: any, idx: number) => {
        const amount =
          typeof payment?.amount === "number"
            ? payment.amount
            : typeof payment?.value === "number"
              ? payment.value
              : typeof payment?.total === "number"
                ? payment.total
                : 0;
        if (!(amount > 0)) return null;
        const status =
          payment?.payment_status ??
          payment?.paymentStatus ??
          payment?.status ??
          payment?.transaction_status ??
          payment?.transactionStatus;
        if (!isSettledPaymentStatus(status)) return null;
        const method =
          payment?.method ??
          payment?.payment_method ??
          payment?.paymentMethod ??
          payment?.payment_method_id;
        const label =
          PaymentMethodLabel[method as PaymentMethod] ??
          paymentMethods.find((m) => m.value === method)?.label ??
          (typeof method === "string" ? method : "Thanh toán");
        return {
          id: payment.id ?? `${label}-${idx}`,
          label,
          amount,
          method,
          ref_code: payment.ref_code || payment.reference_code || "",
          created_date: payment.created_date || payment.date || "",
          receiver_bank_name: payment.receiver_bank_name || "",
          receiver_account_number: payment.receiver_account_number || "",
          receiver_account_name: payment.receiver_account_name || "",
          transfer_at: payment.transfer_at || "",
          payment_status: status,
          debt_status: payment.debt_status,
        };
      })
      .filter(
        (entry): entry is NonNullable<typeof entry> => entry !== null,
      );
  }, [orderDetails, paymentMethods]);
  const shouldShowPersistedPaymentHistory =
    paymentHistory.length > 0 && !isAdjustmentMode;

  const isPendingApproval = adjustmentResult?.status === "PendingApproval";
  const isOrderEditable =
    orderDetails?.status !== OrderStatus.Canceled && !isPendingApproval;
  const isPaymentEditable = isOrderEditable;

  const amountDue = grandTotalAfterCards;
  const hasPaymentRows = paymentHistory.length > 0;
  const paidAmountFromHistory = paymentHistory.reduce((sum, entry) => {
    const amount = Number(entry.amount || 0);
    if (amount <= 0) return sum;
    return sum + amount;
  }, 0);
  const paidAmount = hasEditablePaymentRows
    ? paymentEnteredTotal
    : isPaymentEditable
      ? paidTotal
      : hasPaymentRows
        ? paidAmountFromHistory
        : paidTotal;
  const remainingToPay = Math.max(0, amountDue - paidAmount);
  const paymentEntries = state.payments.additional_payments || [];
  const quickPaymentAmounts = useMemo(
    () =>
      Array.from(
        new Set(
          [remainingToPay, grandTotalAfterCards, 100000, 200000, 500000].filter(
            (amount): amount is number =>
              typeof amount === "number" && Number.isFinite(amount) && amount > 0,
          ),
        ),
      ).sort((a, b) => a - b),
    [grandTotalAfterCards, remainingToPay],
  );
  const computedDebtStatus =
    remainingToPay > 0.01 ? DebtStatus.Yes : DebtStatus.No;
  const computedPaymentStatus =
    paidAmount > 0 ? PaymentStatus.Completed : PaymentStatus.Unpaid;

  useEffect(() => {
    if (!hasEditablePaymentRows) return;
    if (paidTotal === paymentEnteredTotal) return;
    orderPatch({ paid_total: paymentEnteredTotal });
  }, [
    hasEditablePaymentRows,
    orderPatch,
    paidTotal,
    paymentEnteredTotal,
  ]);

  useEffect(() => {
    if (
      state.payments.debt_status === computedDebtStatus &&
      state.payments.payment_status === computedPaymentStatus
    ) {
      return;
    }
    paymentsPatch({
      debt_status: computedDebtStatus,
      payment_status: computedPaymentStatus,
    });
  }, [
    computedDebtStatus,
    computedPaymentStatus,
    paymentsPatch,
    state.payments.debt_status,
    state.payments.payment_status,
  ]);

  useEffect(() => {
    if (paymentInput === 0 && remainingToPay > 0) {
      setPaymentInput(remainingToPay);
    }
  }, [remainingToPay, paymentInput]);
  const remainingBalance = Math.max(0, grandTotalAfterCards - paidAmount);

  useEffect(() => {
    if (!requiresReceiverAccount(state.payments.method)) return;
    if (
      state.payments.receiver_branch_bank_account_id &&
      state.payments.receiver_bank_name &&
      state.payments.receiver_account_number &&
      state.payments.receiver_account_name &&
      state.payments.transfer_at
    ) {
      return;
    }
    const nextMeta = buildTransferMeta(state.payments.method, state.payments);
    paymentsPatch(nextMeta);
  }, [
    buildTransferMeta,
    paymentsPatch,
    state.payments,
    state.payments.method,
  ]);
  const baseAfterLineDiscount = useMemo(
    () =>
      Math.max(
        0,
        (state.order.subtotal || 0) - (state.order.line_discount_total || 0),
      ),
    [state.order.subtotal, state.order.line_discount_total],
  );
  const couponBaseAmount = Math.max(
    0,
    baseAfterLineDiscount - (state.order.order_discount_total || 0),
  );
  const snapshotState = (s: typeof state) =>
    JSON.stringify({
      order: s.order,
      items: s.items,
      payments: s.payments,
      voucher_infor: s.voucher_infor,
    });
  const currentSnapshot = useMemo(() => snapshotState(state), [state]);
  const hasUnsavedChanges = useMemo(() => {
    if (!initialSnapshot) {
      return false;
    }

    return currentSnapshot !== initialSnapshot;
  }, [currentSnapshot, initialSnapshot]);

  const getItemDiscount = (item: OrderItem) => {
    const lineTotal = (item.price || 0) * (item.quantity || 0);
    if (typeof item.discountAmount === "number") return item.discountAmount;
    if (typeof item.discountPercent === "number") {
      return Math.round((lineTotal * item.discountPercent) / 100);
    }
    return 0;
  };

  const handleOrderDiscountApply = (
    discountPercent: number,
    discountAmount: number,
    _usePoints: boolean,
    source: "percent" | "amount",
  ) => {
    const normalizedAmount =
      discountAmount > 0
        ? Math.min(discountAmount, baseAfterLineDiscount)
        : Math.round((baseAfterLineDiscount * discountPercent) / 100);
    const normalizedPercent =
      discountPercent > 0
        ? Math.min(100, Math.max(0, discountPercent))
        : baseAfterLineDiscount > 0
          ? Math.round((normalizedAmount / baseAfterLineDiscount) * 100)
          : 0;

    if (source === "percent") {
      orderPatch({
        order_discount_rate: normalizedPercent,
        order_discount_total: 0,
      });
    } else {
      orderPatch({
        order_discount_total: normalizedAmount,
        order_discount_rate: 0,
      });
    }
  };

  // Coupon helpers
  const normalizePromotionConditions = (
    conditions: IPromotionCondition[] | undefined,
  ) =>
    (conditions ?? []).map((condition) => ({
      ...condition,
      from_price: Number(condition.from_price ?? 0),
      value: Number(condition.value ?? 0),
    }));

  const couponEligibility = useMemo(() => {
    return usableCoupons.map((coupon) => {
      const conditions = normalizePromotionConditions(
        Array.isArray(coupon.promotion_conditions)
          ? coupon.promotion_conditions
          : [],
      );
      const sortedConditions = conditions
        .slice()
        .sort((a, b) => a.from_price - b.from_price);
      const minCondition = sortedConditions[0];
      const eligibleConditions = sortedConditions.filter(
        (condition) => condition.from_price <= couponBaseAmount,
      );
      const appliedCondition =
        eligibleConditions[eligibleConditions.length - 1] ?? null;
      const nextCondition = sortedConditions.find(
        (condition) => condition.from_price > couponBaseAmount,
      );
      const minRequired = minCondition?.from_price ?? 0;
      const isEligible = couponBaseAmount >= minRequired;
      const neededAmount = Math.max(
        (nextCondition?.from_price ?? minRequired) - couponBaseAmount,
        0,
      );
      const discountType =
        typeof appliedCondition?.type === "number"
          ? appliedCondition.type
          : typeof coupon.discount_type === "number"
            ? coupon.discount_type
            : minCondition?.type;
      const discountValue =
        typeof appliedCondition?.value === "number"
          ? appliedCondition.value
          : typeof coupon.discount_value === "number"
            ? coupon.discount_value
            : minCondition?.value;
      const appliedDiscountAmount =
        typeof discountValue === "number"
          ? Math.min(
              couponBaseAmount,
              discountType === 1
                ? (couponBaseAmount * discountValue) / 100
                : discountValue,
            )
          : 0;

      return {
        coupon,
        isEligible,
        neededAmount,
        discountType,
        discountValue,
        minRequired,
        sortedConditions,
        appliedCondition,
        appliedDiscountAmount,
      };
    });
  }, [couponBaseAmount, usableCoupons]);

  const applyCouponEntry = (entry: (typeof couponEligibility)[number]) => {
    const code = entry.coupon.code ?? "";
    orderPatch({
      coupon_code: code,
      coupon_discount_total: entry.appliedDiscountAmount,
    });
    setIsCouponModalOpen(false);
    toast.success(`Đã áp dụng coupon ${code}`);
  };

  // Payment entries handlers
  const handleAddPaymentEntry = (
    payload?: Partial<
      NonNullable<typeof state.payments.additional_payments>[number]
    >,
  ) => {
    const current = state.payments.additional_payments || [];
    paymentsPatch({
      additional_payments: [
        ...current,
        {
          method: payload?.method ?? PaymentMethod.Cash,
          amount: payload?.amount ?? 0,
          ref_code: payload?.ref_code ?? "",
          ...(requiresReceiverAccount(payload?.method)
            ? buildTransferMeta(payload?.method as PaymentMethod, payload)
            : {}),
        },
      ],
    });
  };

  const handlePaymentEntryChange = (
    index: number,
    patch: Partial<
      NonNullable<typeof state.payments.additional_payments>[number]
    >,
  ) => {
    const current = state.payments.additional_payments || [];
    const next = current.map((payment, idx) =>
      idx === index ? { ...payment, ...patch } : payment,
    );
    paymentsPatch({ additional_payments: next });
  };

  const handleRemovePaymentEntry = (index: number) => {
    const current = state.payments.additional_payments || [];
    paymentsPatch({
      additional_payments: current.filter((_, idx) => idx !== index),
    });
  };

  const handlePaidTotalInputChange = (value: number) => {
    const nextPaidTotal = Math.max(0, Number(value || 0));
    orderPatch({ paid_total: nextPaidTotal });

    if (hasSingleEditablePaymentRow) {
      handlePaymentEntryChange(0, { amount: nextPaidTotal });
    }

    setPaymentInput(Math.max(0, amountDue - nextPaidTotal));
  };

  // Sync main method when editing multiple payments
  useEffect(() => {
    if (!isOrderEditable || isAdjustmentMode) return;
    const entries = state.payments.additional_payments || [];
    if (!entries.length) return;
    if (
      entries.length > 1 &&
      state.payments.method !== PaymentMethod.Multiple
    ) {
      paymentsPatch({ method: PaymentMethod.Multiple });
    }
    if (
      entries.length === 1 &&
      state.payments.method === PaymentMethod.Multiple
    ) {
      paymentsPatch({ method: entries[0].method || PaymentMethod.Cash });
    }
  }, [
    isOrderEditable,
    state.payments.additional_payments,
    state.payments.method,
    paymentsPatch,
    isAdjustmentMode,
  ]);

  if (isLoadingOrder) {
    return (
      <div className="min-h-screen bg-background">
        <div className="sticky top-0 z-30 bg-card border-b shadow-sm">
          <div className="px-6 py-4 flex items-center gap-4">
            <Skeleton className="h-9 w-9 rounded-lg" />
            <div className="flex-1">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-32 mt-1" />
            </div>
          </div>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <Skeleton className="h-64 rounded-xl" />
              <Skeleton className="h-48 rounded-xl" />
            </div>
            <div className="space-y-4">
              <Skeleton className="h-40 rounded-xl" />
              <Skeleton className="h-32 rounded-xl" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!orderDetails) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <AlertTriangle className="h-12 w-12 text-amber-500 mx-auto mb-4" />
          <h2 className="text-lg font-semibold">Không tìm thấy đơn hàng</h2>
          <p className="text-muted-foreground mt-1">
            Đơn hàng có thể đã bị xóa hoặc không tồn tại.
          </p>
          <Button onClick={() => router.push("/orders")} className="mt-4">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Quay lại danh sách
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="flex h-screen overflow-hidden bg-slate-100/70 text-sm">
        <div className="mx-auto flex h-full w-full max-w-[1720px] min-w-0 flex-col overflow-hidden bg-white text-sm 2xl:border-x 2xl:border-slate-200/80">
          <header className="relative z-30 isolate shrink-0 border-b border-slate-200 bg-gradient-to-r from-white via-slate-50 to-emerald-50/40">
            <div className="relative z-30 mx-auto flex w-full max-w-[1640px] flex-wrap items-center justify-between gap-2 px-3 py-2 2xl:px-4">
              <div className="flex min-w-0 flex-1 basis-[420px] items-center gap-2.5">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => router.push("/orders")}
                  className="h-7 w-7 shrink-0 rounded-full text-slate-700 hover:bg-slate-100"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                </Button>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h1 className="truncate text-[13px] font-semibold leading-5 text-slate-900">
                      POS {isAdjustmentMode ? "điều chỉnh" : "chỉnh sửa"} đơn hàng{" "}
                      {orderDetails.code}
                    </h1>
                    {getStatusBadge(orderDetails.status)}
                  </div>
                  <p className="text-[11px] leading-4 text-slate-500">
                    Tạo ngày {getDateTime(orderDetails.created_date, "datetime")}
                  </p>
                </div>
              </div>

              <div className="relative z-40 flex shrink-0 items-center gap-1.5 pointer-events-auto">
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => setIsAdjustmentHistoryOpen(true)}
                  type="button"
                  className="pointer-events-auto h-7 whitespace-nowrap border-slate-200 bg-white/90 px-2.5 text-[13px] text-slate-700 hover:bg-slate-50"
                >
                  <ClipboardList className="mr-1.5 h-3.5 w-3.5" />
                  Lịch sử chỉnh sửa{adjustmentCount > 0 ? ` (${adjustmentCount})` : ""}
                </Button>
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => router.push("/orders")}
                  type="button"
                  disabled={isSaving}
                  className="pointer-events-auto h-7 whitespace-nowrap border-slate-200 bg-white/90 px-2.5 text-[13px] text-slate-700 hover:bg-slate-50"
                >
                  <X className="mr-1.5 h-3.5 w-3.5" />
                  Hủy
                </Button>
                <Button
                  size="xs"
                  onClick={handleSaveOrder}
                  type="button"
                  disabled={!isOrderEditable || isSaving || !hasUnsavedChanges}
                  className="pointer-events-auto h-7 whitespace-nowrap bg-gradient-to-r from-emerald-600 to-teal-600 px-2.5 text-[13px] hover:from-emerald-700 hover:to-teal-700"
                >
                  {isSaving ? (
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="mr-1.5 h-3.5 w-3.5" />
                  )}
                  {isSaving
                    ? "Đang lưu..."
                    : isAdjustmentMode
                      ? "Gửi điều chỉnh"
                      : "Lưu thay đổi"}
                </Button>
              </div>
            </div>
          </header>

          {!isOrderEditable && orderDetails.status === OrderStatus.Canceled && (
            <div className="shrink-0 border-b border-amber-200 bg-amber-50 px-3 py-2">
              <div className="flex items-center gap-2 text-sm text-amber-800">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                Đơn hàng đã hủy, không thể chỉnh sửa thêm.
              </div>
            </div>
          )}

          <div className="mx-auto flex min-h-0 w-full max-w-[1640px] flex-1 gap-3 overflow-hidden bg-slate-100/60 px-3 py-3 2xl:gap-4 2xl:px-4">
            <OrderEditPosLeftPane
              className="2xl:max-w-[1224px]"
              isEditable={isOrderEditable}
              onOpenCatalog={() => setIsCatalogOpen(true)}
              onSelectService={handleAddService}
              onSelectProduct={handleAddProduct}
              onEditItem={handleEditItem}
              onEditVoucherUsage={openVoucherUsageModal}
              onOpenServiceCards={() => {
                setServiceCardModalPreset(null);
                setIsServiceCardsOpen(true);
              }}
            />
            <CheckoutSidebar
              isEditable={isOrderEditable}
              paymentHistory={paymentHistory}
              onApplyCoupon={handleApplyCoupon}
              onApplyCouponEntry={applyCouponEntry}
              onRemoveCoupon={handleRemoveCoupon}
              eligibleCoupons={couponEligibility.filter((entry) => entry.isEligible)}
              ineligibleCoupons={couponEligibility.filter(
                (entry) => !entry.isEligible,
              )}
              couponLoading={Boolean(state.customer.id && isUsableCouponsFetching)}
              onOpenCouponModal={() => setIsCouponModalOpen(true)}
              onConfirm={handleConfirmOrderUpdate}
            />
          </div>
        </div>
      </div>

      <OrderItemEditModal
        open={!!pendingAddItem}
        onOpenChange={(open) => !open && setPendingAddItem(null)}
        item={pendingModalItem}
        onSave={handleConfirmAddItem}
        mode="add"
      />
      <OrderItemEditModal
        open={!!editItem}
        onOpenChange={(open) => !open && setEditItem(null)}
        item={editItem}
        onSave={handleConfirmEditItem}
      />
      {pendingVoucherUsage && (
        <OrderItemEditModal
          open={true}
          onOpenChange={() => setPendingVoucherUsage(null)}
          item={pendingVoucherUsage.item}
          onSave={handleConfirmVoucherUsage}
        />
      )}

      <Sheet open={isCatalogOpen} onOpenChange={setIsCatalogOpen}>
        <SheetContent side="right" className="w-full p-0 sm:max-w-xl">
          <SheetHeader className="border-b p-4 pr-14">
            <SheetTitle>Thêm vào đơn hàng</SheetTitle>
          </SheetHeader>
          <Tabs
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as "services" | "products" | "cards")}
            className="flex-1"
          >
            <TabsList className="mx-4 mt-2 grid w-[calc(100%-2rem)] grid-cols-3">
              <TabsTrigger value="services" className="justify-center">
                Dịch vụ
              </TabsTrigger>
              <TabsTrigger value="products" className="justify-center">
                Sản phẩm
              </TabsTrigger>
              <TabsTrigger value="cards" className="justify-center">
                Thẻ
              </TabsTrigger>
            </TabsList>
            <ScrollArea className="h-[calc(100vh-140px)]">
              <TabsContent value="services" className="m-0 p-4">
                <ServiceList onAdd={handleAddService} />
              </TabsContent>
              <TabsContent value="products" className="m-0 p-4">
                <ProductList onAdd={handleAddProduct} />
              </TabsContent>
              <TabsContent value="cards" className="m-0 p-4">
                {state.customer.id > 0 ? (
                  <div className="space-y-4">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <Input
                        value={cardSearchTerm}
                        onChange={(event) => setCardSearchTerm(event.target.value)}
                        placeholder="Tìm kiếm thẻ theo tên hoặc mã"
                        className="h-9 border-slate-200 bg-white pl-9 text-sm"
                      />
                    </div>

                    <section className="space-y-2">
                      <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2">
                        <div className="text-sm font-semibold text-emerald-900">
                          Thẻ đã mua
                        </div>
                        <div className="text-xs text-emerald-700">
                          Dùng thẻ đã sở hữu
                        </div>
                      </div>

                      {purchasedCards.length > 0 ? (
                        <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                          {purchasedCards.map((voucher) => (
                            <div
                              key={voucher.id}
                              className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm"
                            >
                              <div className="flex items-start gap-3">
                                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                                  {voucher.type === CardType.Combo ? (
                                    <Layers className="h-5 w-5" />
                                  ) : (
                                    <CreditCard className="h-5 w-5" />
                                  )}
                                </span>

                                <div className="min-w-0 flex-1">
                                  <div className="truncate text-sm font-semibold text-slate-900">
                                    {voucher.voucher_name}
                                  </div>
                                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                                    <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-medium text-slate-600">
                                      {voucher.code || `#${voucher.id}`}
                                    </span>
                                    <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 font-medium text-emerald-700">
                                      {getVoucherTypeLabel(
                                        voucher.type,
                                        voucher.type_name,
                                      )}
                                    </span>
                                    {purchasedUsageIds.has(voucher.id) ? (
                                      <span className="rounded-md bg-amber-50 px-1.5 py-0.5 font-medium text-amber-700">
                                        Đang dùng trong đơn
                                      </span>
                                    ) : null}
                                  </div>
                                </div>
                              </div>

                              <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                                <span>Còn lại</span>
                                <span className="font-semibold text-slate-900">
                                  {getPurchasedCardRemainingLabel(voucher)}
                                </span>
                              </div>

                              <Button
                                type="button"
                                size="sm"
                                onClick={() => {
                                  setServiceCardModalPreset({
                                    customerVoucherId: voucher.id,
                                    step: "assign",
                                  });
                                  setIsCatalogOpen(false);
                                  setIsServiceCardsOpen(true);
                                }}
                                disabled={!isOrderEditable}
                                className="mt-3 h-8 w-full bg-emerald-600 text-sm hover:bg-emerald-700"
                              >
                                Sử dụng thẻ
                              </Button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="rounded-lg border border-dashed border-slate-200 px-3 py-4 text-sm text-slate-500">
                          Khách hàng hiện chưa có thẻ đã mua để sử dụng.
                        </div>
                      )}
                    </section>

                    <section className="space-y-2">
                      <div className="flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50 px-3 py-2">
                        <div className="text-sm font-semibold text-blue-900">
                          Mua thẻ mới
                        </div>
                        <div className="text-xs text-blue-700">
                          Thêm thẻ bán cho khách
                        </div>
                      </div>

                      {availableCards.length > 0 ? (
                        <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                          {availableCards.map((voucher) => (
                            <div
                              key={voucher.id}
                              className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm"
                            >
                              <div className="flex items-start gap-3">
                                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                                  {voucher.type === CardType.Combo ? (
                                    <Layers className="h-5 w-5" />
                                  ) : (
                                    <CreditCard className="h-5 w-5" />
                                  )}
                                </span>

                                <div className="min-w-0 flex-1">
                                  <div className="truncate text-sm font-semibold text-slate-900">
                                    {voucher.name}
                                  </div>
                                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                                    <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-medium text-slate-600">
                                      {voucher.code || `#${voucher.id}`}
                                    </span>
                                    <span className="rounded-md bg-blue-50 px-1.5 py-0.5 font-medium text-blue-700">
                                      {getVoucherTypeLabel(voucher.type)}
                                    </span>
                                    {purchasedVoucherItemIds.has(voucher.id) ? (
                                      <span className="rounded-md bg-amber-50 px-1.5 py-0.5 font-medium text-amber-700">
                                        Đã có trong đơn
                                      </span>
                                    ) : null}
                                  </div>
                                </div>
                              </div>

                              <div className="mt-3 space-y-1 text-xs">
                                <div className="flex items-center justify-between text-slate-500">
                                  <span>Hạn mức</span>
                                  <span className="font-semibold text-slate-900">
                                    {getAvailableCardQuotaLabel(voucher)}
                                  </span>
                                </div>
                                <div className="flex items-center justify-between text-slate-500">
                                  <span>Giá bán</span>
                                  <span className="font-semibold text-emerald-700">
                                    {formatCurrencyVND(Number(voucher.price || 0))}
                                  </span>
                                </div>
                              </div>

                              <Button
                                type="button"
                                size="sm"
                                onClick={() => handleAddVoucherPurchase(voucher)}
                                disabled={!isOrderEditable}
                                className="mt-3 h-8 w-full bg-blue-600 text-sm hover:bg-blue-700"
                              >
                                {purchasedVoucherItemIds.has(voucher.id)
                                  ? "Mua thêm"
                                  : "Thêm thẻ"}
                              </Button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="rounded-lg border border-dashed border-slate-200 px-3 py-4 text-sm text-slate-500">
                          Không tìm thấy thẻ phù hợp để bán thêm.
                        </div>
                      )}
                    </section>
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed border-slate-200 px-3 py-4 text-sm text-slate-500">
                    Hãy chọn khách hàng trước để xem thẻ đã mua và thêm thẻ mới.
                  </div>
                )}
              </TabsContent>
            </ScrollArea>
          </Tabs>
        </SheetContent>
      </Sheet>

      <ServiceCardsModal
        open={isServiceCardsOpen}
        onOpenChange={(open) => {
          setIsServiceCardsOpen(open);
          if (!open) {
            setServiceCardModalPreset(null);
          }
        }}
        selectedCustomer={state.customer.id > 0 ? state.customer : null}
        voucherInfor={state.voucher_infor}
        onAddToOrder={handleServiceCardsAddToOrder}
        initialStep={serviceCardModalPreset?.step}
        presetCustomerVoucherId={serviceCardModalPreset?.customerVoucherId}
      />

      <OrderDiscountModal
        isOpen={isOrderDiscountModalOpen}
        onClose={() => setIsOrderDiscountModalOpen(false)}
        totalAmount={baseAfterLineDiscount}
        currentDiscountAmount={state.order.order_discount_total || 0}
        currentDiscountPercent={state.order.order_discount_rate || 0}
        onApplyDiscount={handleOrderDiscountApply}
      />

      <CouponSelectionModal
        open={isCouponModalOpen}
        onOpenChange={setIsCouponModalOpen}
        couponBaseAmount={couponBaseAmount}
        eligibleCoupons={couponEligibility.filter((entry) => entry.isEligible)}
        ineligibleCoupons={couponEligibility.filter(
          (entry) => !entry.isEligible,
        )}
        onSelect={applyCouponEntry}
        applyDisabled={!isOrderEditable}
      />

      <Dialog
        open={isAdjustmentModalOpen}
        onOpenChange={setIsAdjustmentModalOpen}
      >
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Điều chỉnh đơn đã hoàn thành</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              Thay đổi sẽ tạo phiếu điều chỉnh và có thể cần kế toán duyệt trước
              khi áp dụng.
            </div>
            {isPendingApproval && (
              <div className="rounded-lg border border-amber-200 bg-amber-100/60 p-3 text-xs text-amber-800">
                Phiếu điều chỉnh đang chờ duyệt, vui lòng không thao tác tiếp.
              </div>
            )}
            {(adjustmentResult?.warning || adjustmentResult?.errorCode) && (
              <div className="rounded-lg border border-amber-200 bg-amber-100/60 p-3 text-xs text-amber-800">
                {adjustmentResult?.warning && (
                  <div>{adjustmentResult.warning}</div>
                )}
                {adjustmentResult?.errorCode && (
                  <div className="mt-1">
                    Mã lỗi: {adjustmentResult.errorCode}
                  </div>
                )}
              </div>
            )}

            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Lý do điều chỉnh *</Label>
                <textarea
                  value={adjustmentReason}
                  onChange={(e) => setAdjustmentReason(e.target.value)}
                  placeholder="Nhập lý do điều chỉnh..."
                  disabled={!isOrderEditable}
                  className="h-24 w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>

              {canForceAdjustment && (
                <label className="flex items-center gap-2 text-xs text-amber-800">
                  <Checkbox
                    checked={isForceAdjustment}
                    onCheckedChange={(val) =>
                      setIsForceAdjustment(Boolean(val))
                    }
                    disabled={!isOrderEditable}
                  />
                  Cho phép điều chỉnh vượt khóa thời gian
                </label>
              )}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setIsAdjustmentModalOpen(false)}
              disabled={isSaving}
            >
              Hủy
            </Button>
            <Button
              className="bg-emerald-600 hover:bg-emerald-700"
              disabled={!isOrderEditable || isSaving || !hasUnsavedChanges}
              onClick={async () => {
                setIsSaving(true);
                try {
                  const success = await submitOrderAdjustment();
                  if (success) {
                    setIsAdjustmentModalOpen(false);
                    router.push("/orders");
                  }
                } finally {
                  setIsSaving(false);
                }
              }}
            >
              {isSaving ? "Đang gửi..." : "Gửi điều chỉnh"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <OrderAdjustmentHistorySheet
        orderId={orderId}
        orderCode={orderDetails?.code}
        open={isAdjustmentHistoryOpen}
        onOpenChange={setIsAdjustmentHistoryOpen}
      />

      <OrderEditGuideModal
        open={isGuideModalOpen}
        onOpenChange={setIsGuideModalOpen}
      />
    </>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-white">
      <div className="flex w-full flex-col overflow-hidden">
        <header className="h-[60px] shrink-0 border-b border-gray-200 bg-white">
          <div className="flex h-full items-center justify-between px-4">
            <div className="flex min-w-0 items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => router.push("/orders")}
                className="h-9 w-9 shrink-0"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>

              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-emerald-50">
                  <Receipt className="h-4 w-4 text-emerald-600" />
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h1 className="truncate text-sm font-semibold text-gray-900">
                      {isAdjustmentMode ? "Điều chỉnh" : "Chỉnh sửa"} đơn hàng{" "}
                      {orderDetails.code}
                    </h1>
                    {getStatusBadge(orderDetails.status)}
                  </div>
                  <p className="text-xs text-gray-500">
                    Tạo ngày {getDateTime(orderDetails.created_date, "datetime")}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsGuideModalOpen(true)}
                className="h-9 border-gray-200 bg-white"
              >
                <CircleHelp className="mr-2 h-4 w-4" />
                Giải thích
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push("/orders")}
                disabled={isSaving}
                className="h-9 border-gray-200 bg-white"
              >
                <X className="mr-2 h-4 w-4" />
                Hủy
              </Button>
              <Button
                size="sm"
                onClick={handleSaveOrder}
                disabled={!isOrderEditable || isSaving || !hasUnsavedChanges}
                className="h-9 bg-emerald-600 hover:bg-emerald-700"
              >
                {isSaving ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="mr-2 h-4 w-4" />
                )}
                {isSaving
                  ? "Đang lưu..."
                  : isAdjustmentMode
                    ? "Gửi điều chỉnh"
                    : "Lưu thay đổi"}
              </Button>
            </div>
          </div>
        </header>

        {!isOrderEditable && orderDetails.status === OrderStatus.Canceled && (
          <div className="shrink-0 border-b border-amber-200 bg-amber-50 px-4 py-2.5">
            <div className="flex items-center gap-2 text-sm text-amber-800">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              Đơn hàng đã hủy, không thể chỉnh sửa thêm.
            </div>
          </div>
        )}

        <div className="flex flex-1 overflow-hidden">
          <OrderEditLeftPane
            isEditable={isOrderEditable}
            onAddItem={() => setIsCatalogOpen(true)}
            onManageVouchers={() => setIsServiceCardsOpen(true)}
          />

          <OrderEditRightPane
            isEditable={isOrderEditable}
            onConfirm={handleConfirmOrderUpdate}
          />
        </div>
      </div>

      <Dialog
        open={isAdjustmentModalOpen}
        onOpenChange={setIsAdjustmentModalOpen}
      >
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Điều chỉnh đơn đã hoàn thành</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              Thay đổi sẽ tạo phiếu điều chỉnh và có thể cần kế toán duyệt trước
              khi áp dụng.
            </div>
            {isPendingApproval && (
              <div className="rounded-lg border border-amber-200 bg-amber-100/60 p-3 text-xs text-amber-800">
                Phiếu điều chỉnh đang chờ duyệt, vui lòng không thao tác tiếp.
              </div>
            )}
            {(adjustmentResult?.warning || adjustmentResult?.errorCode) && (
              <div className="rounded-lg border border-amber-200 bg-amber-100/60 p-3 text-xs text-amber-800">
                {adjustmentResult?.warning && (
                  <div>{adjustmentResult.warning}</div>
                )}
                {adjustmentResult?.errorCode && (
                  <div className="mt-1">
                    Mã lỗi: {adjustmentResult.errorCode}
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="text-xs">Lý do điều chỉnh *</Label>
                <textarea
                  value={adjustmentReason}
                  onChange={(e) => setAdjustmentReason(e.target.value)}
                  placeholder="Nhập lý do điều chỉnh..."
                  disabled={!isOrderEditable}
                  className="h-24 w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">
                    Phương thức thanh toán ưu tiên
                  </Label>
                  <Select
                    value={
                      typeof preferredPaymentMethod === "number"
                        ? String(preferredPaymentMethod)
                        : ""
                    }
                    onValueChange={(val) =>
                      setPreferredPaymentMethod(Number(val) as PaymentMethod)
                    }
                    disabled={!isOrderEditable}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Chọn phương thức" />
                    </SelectTrigger>
                    <SelectContent>
                      {paymentMethods.map((method) => (
                        <SelectItem
                          key={method.value}
                          value={String(method.value)}
                        >
                          <div className="flex items-center gap-2">
                            <method.icon className="w-4 h-4" />
                            {method.label}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-[11px] text-muted-foreground">
                    Dùng khi phát sinh công nợ hoặc hoàn tiền sau điều chỉnh.
                  </p>
                </div>

                {canForceAdjustment && (
                  <label className="flex items-center gap-2 text-xs text-amber-800">
                    <Checkbox
                      checked={isForceAdjustment}
                      onCheckedChange={(val) =>
                        setIsForceAdjustment(Boolean(val))
                      }
                      disabled={!isOrderEditable}
                    />
                    Cho phép điều chỉnh vượt khóa thời gian
                  </label>
                )}
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setIsAdjustmentModalOpen(false)}
              disabled={isSaving}
            >
              Hủy
            </Button>
            <Button
              className="bg-emerald-600 hover:bg-emerald-700"
              disabled={!isOrderEditable || isSaving}
              onClick={async () => {
                setIsSaving(true);
                try {
                  const success = await submitOrderAdjustment();
                  if (success) {
                    setIsAdjustmentModalOpen(false);
                    router.push("/orders");
                  }
                } finally {
                  setIsSaving(false);
                }
              }}
            >
              {isSaving ? "Đang gửi..." : "Gửi điều chỉnh"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Sheet open={isCatalogOpen} onOpenChange={setIsCatalogOpen}>
        <SheetContent side="right" className="w-full p-0 sm:max-w-xl">
          <SheetHeader className="border-b p-4">
            <SheetTitle>Thêm sản phẩm / dịch vụ</SheetTitle>
          </SheetHeader>
          <Tabs
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as any)}
            className="flex-1"
          >
            <TabsList className="mx-4 mt-2 grid w-[calc(100%-2rem)] grid-cols-2">
              <TabsTrigger value="services" className="justify-center">
                Dịch vụ
              </TabsTrigger>
              <TabsTrigger value="products" className="justify-center">
                Sản phẩm
              </TabsTrigger>
            </TabsList>
            <ScrollArea className="h-[calc(100vh-140px)]">
              <TabsContent value="services" className="m-0 p-4">
                <ServiceList onAdd={handleAddService} />
              </TabsContent>
              <TabsContent value="products" className="m-0 p-4">
                <ProductList onAdd={handleAddProduct} />
              </TabsContent>
            </ScrollArea>
          </Tabs>
        </SheetContent>
      </Sheet>

      <OrderItemEditModal
        open={!!pendingAddItem}
        onOpenChange={(open) => !open && setPendingAddItem(null)}
        item={pendingModalItem}
        onSave={handleConfirmAddItem}
        mode="add"
      />
      <OrderItemEditModal
        open={!!editItem}
        onOpenChange={(open) => !open && setEditItem(null)}
        item={editItem}
        onSave={handleConfirmEditItem}
      />
      {pendingVoucherUsage && (
        <OrderItemEditModal
          open={true}
          onOpenChange={() => setPendingVoucherUsage(null)}
          item={pendingVoucherUsage.item}
          onSave={handleConfirmVoucherUsage}
        />
      )}

      <Dialog
        open={moneyModalState.open}
        onOpenChange={(open) =>
          setMoneyModalState((prev) => ({ ...prev, open }))
        }
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {moneyModalState.mode === "add"
                ? "Thêm thẻ tiền"
                : "Chỉnh sửa thẻ tiền"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs">Thẻ tiền</Label>
              <Select
                value={
                  moneyModalState.customerVoucherId
                    ? String(moneyModalState.customerVoucherId)
                    : undefined
                }
                onValueChange={(value) =>
                  setMoneyModalState((prev) => ({
                    ...prev,
                    customerVoucherId: Number(value),
                  }))
                }
                disabled={!isOrderEditable}
              >
                <SelectTrigger className="h-9">
                  <SelectValue placeholder="Chọn thẻ tiền của khách" />
                </SelectTrigger>
                <SelectContent>
                  {purchasedBalanceCards.map((voucher) => (
                    <SelectItem key={voucher.id} value={String(voucher.id)}>
                      {`${voucher.voucher_name || `Thẻ tiền #${voucher.id}`} - ${formatCurrencyVND(Number(voucher.remaining_balance || 0))}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Số tiền sử dụng</Label>
              <NumberInput
                value={moneyModalState.amount || 0}
                onChange={(val) =>
                  setMoneyModalState((prev) => ({ ...prev, amount: val }))
                }
                isMoney
                disabled={!isOrderEditable}
                className="h-9"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() =>
                setMoneyModalState((prev) => ({ ...prev, open: false }))
              }
            >
              Hủy
            </Button>
            <Button
              className="bg-emerald-600 hover:bg-emerald-700"
              onClick={handleSaveMoneyModal}
              disabled={!isOrderEditable}
            >
              Lưu
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <ServiceCardsModal
        open={isServiceCardsOpen}
        onOpenChange={setIsServiceCardsOpen}
        selectedCustomer={state.customer.id > 0 ? state.customer : null}
        voucherInfor={state.voucher_infor}
        onAddToOrder={handleServiceCardsAddToOrder}
      />

      <OrderDiscountModal
        isOpen={isOrderDiscountModalOpen}
        onClose={() => setIsOrderDiscountModalOpen(false)}
        totalAmount={baseAfterLineDiscount}
        currentDiscountAmount={state.order.order_discount_total || 0}
        currentDiscountPercent={state.order.order_discount_rate || 0}
        onApplyDiscount={handleOrderDiscountApply}
      />

      <CouponSelectionModal
        open={isCouponModalOpen}
        onOpenChange={setIsCouponModalOpen}
        couponBaseAmount={couponBaseAmount}
        eligibleCoupons={couponEligibility.filter((entry) => entry.isEligible)}
        ineligibleCoupons={couponEligibility.filter(
          (entry) => !entry.isEligible,
        )}
        onSelect={applyCouponEntry}
        applyDisabled={!isOrderEditable}
      />

      <OrderEditGuideModal
        open={isGuideModalOpen}
        onOpenChange={setIsGuideModalOpen}
      />
    </div>
  );

  return (
    <div className="min-h-screen bg-muted/30">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-card border-b shadow-sm">
        <div className="px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => router.push("/orders")}
              className="h-9 w-9"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Receipt className="h-5 w-5 text-primary" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-lg font-semibold">
                    {isAdjustmentMode ? "Điều chỉnh" : "Chỉnh sửa"} đơn hàng{" "}
                    {orderDetails.code}
                  </h1>
                  {getStatusBadge(orderDetails.status)}
                </div>
                <p className="text-xs text-muted-foreground">
                  Tạo ngày {getDateTime(orderDetails.created_date, "datetime")}
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              onClick={() => setIsAdjustmentHistoryOpen(true)}
            >
              <ClipboardList className="w-4 h-4 mr-2" />
              Lịch sử chỉnh sửa{adjustmentCount > 0 ? ` (${adjustmentCount})` : ""}
            </Button>
            <Button
              variant="outline"
              onClick={() => setIsGuideModalOpen(true)}
            >
              <CircleHelp className="w-4 h-4 mr-2" />
              Giải thích luồng
            </Button>
            <Button
              variant="outline"
              onClick={() => router.push("/orders")}
              disabled={isSaving}
            >
              <X className="w-4 h-4 mr-2" />
              Hủy
            </Button>
            <Button
              onClick={handleSaveOrder}
              disabled={!isOrderEditable || isSaving}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              {isSaving ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Save className="w-4 h-4 mr-2" />
              )}
              {isSaving
                ? "Đang lưu..."
                : isAdjustmentMode
                  ? "Gửi điều chỉnh"
                  : "Lưu thay đổi"}
            </Button>
          </div>
        </div>
      </div>

      {/* Warning for non-editable orders */}
      {!isOrderEditable && orderDetails.status === OrderStatus.Canceled && (
        <div className="mx-6 mt-4 p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-center gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0" />
          <div>
            <p className="text-sm font-medium text-amber-800">
              Đơn hàng này không thể chỉnh sửa
            </p>
            <p className="text-xs text-amber-700 mt-0.5">
              Đơn hàng đã bị hủy. Bạn không thể thay đổi nội dung.
            </p>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="p-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Column */}
          <div className="space-y-4">
            {/* Order Items Section */}
            <Collapsible open={isItemsOpen} onOpenChange={setIsItemsOpen}>
              <div className="bg-card rounded-xl border shadow-sm">
                <CollapsibleTrigger asChild>
                  <div className="p-4 border-b flex items-center justify-between cursor-pointer hover:bg-muted/50">
                    <div className="flex items-center gap-2">
                      {isItemsOpen ? (
                        <ChevronDown className="w-4 h-4 text-muted-foreground" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-muted-foreground" />
                      )}
                      <ShoppingCart className="w-5 h-5 text-primary" />
                      <h2 className="font-semibold">Sản phẩm & Dịch vụ</h2>
                      <Badge variant="secondary" className="ml-2">
                        {state.items.length}
                      </Badge>
                    </div>
                    {isOrderEditable && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsCatalogOpen(true);
                        }}
                      >
                        <Plus className="w-4 h-4 mr-2" />
                        Thêm
                      </Button>
                    )}
                  </div>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="p-4">
                    {state.items.length === 0 ? (
                      <div className="text-center py-10">
                        <Package className="h-12 w-12 mx-auto text-muted-foreground/30" />
                        <p className="mt-3 text-sm text-muted-foreground">
                          Chưa có sản phẩm nào trong đơn hàng
                        </p>
                      </div>
                    ) : (
                      <div className="border rounded-lg overflow-hidden">
                        <div className="max-h-[260px] overflow-y-auto">
                          <table className="w-full text-sm table-fixed border-collapse">
                            <colgroup>
                              <col className="w-[40%]" />
                              <col className="w-[80px]" />
                              <col className="w-[130px]" />
                              <col className="w-[130px]" />
                              <col className="w-[140px]" />
                              {isOrderEditable && <col className="w-[80px]" />}
                            </colgroup>
                            <thead className="bg-muted/50 text-[11px] font-semibold text-muted-foreground">
                              <tr>
                                <th className="px-3 py-1.5 text-left">
                                  Sản phẩm / Dịch vụ
                                </th>
                                <th className="px-3 py-1.5 text-center">
                                  Số lượng
                                </th>
                                <th className="px-3 py-1.5 text-right">Giá</th>
                                <th className="px-3 py-1.5 text-right">
                                  Giảm giá
                                </th>
                                <th className="px-3 py-1.5 text-right">
                                  Thành tiền
                                </th>
                                {isOrderEditable && (
                                  <th className="px-3 py-1.5 text-right">
                                    Thao tác
                                  </th>
                                )}
                              </tr>
                            </thead>
                            <tbody className="border-t">
                              {state.items.map((item, index) => {
                                const lineTotal =
                                  (item.price || 0) * (item.quantity || 0);
                                const discountValue = getItemDiscount(item);
                                const lineTotalAfterDiscount = Math.max(
                                  0,
                                  lineTotal - discountValue,
                                );
                                return (
                                  <Fragment key={`${item.id}-${index}`}>
                                    <tr className="text-[13px] align-top bg-white">
                                    <td className="px-3 py-2">
                                      <div className="font-medium text-gray-700 truncate leading-tight text-sm">
                                        {item.name}
                                      </div>
                                      <div className="flex flex-wrap items-center gap-1 text-[11px] text-muted-foreground">
                                        {OrderItemTypeLabel[item.type] && (
                                          <span>{OrderItemTypeLabel[item.type]}</span>
                                        )}
                                        {item.code && (
                                          <Badge
                                            variant="outline"
                                            className="text-[10px] h-4 px-1"
                                          >
                                            {item.code}
                                          </Badge>
                                        )}
                                      </div>
                                    </td>
                                    <td className="px-3 py-2 text-center font-semibold leading-tight">
                                      {item.quantity}
                                    </td>
                                    <td className="px-3 py-2 text-right leading-tight whitespace-nowrap">
                                      {formatCurrency(item.price || 0)}
                                    </td>
                                    <td className="px-3 py-2 text-right leading-tight text-rose-600 whitespace-nowrap">
                                      {discountValue > 0
                                        ? `-${formatCurrency(discountValue)}`
                                        : "-"}
                                    </td>
                                    <td className="px-3 py-2 text-right leading-tight whitespace-nowrap">
                                      <span className="font-semibold text-primary">
                                        {formatCurrency(lineTotalAfterDiscount)}
                                      </span>
                                    </td>
                                    {isOrderEditable && (
                                      <td className="px-3 py-2 text-right">
                                        <div className="flex justify-end items-center gap-1">
                                          <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-7 w-7"
                                            onClick={() => handleEditItem(item)}
                                          >
                                            <Pencil className="h-3.5 w-3.5" />
                                          </Button>
                                          <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-7 w-7 text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                                            onClick={() =>
                                              handleRemoveItem(item)
                                            }
                                          >
                                            <Trash2 className="h-3.5 w-3.5" />
                                          </Button>
                                        </div>
                                      </td>
                                    )}
                                  </tr>
                                    {(item.serviceEmployeeNames?.length ||
                                      item.serviceEmployeeName ||
                                      item.consultantName ||
                                      item.salesName ||
                                      item.referralName) && (
                                      <tr className="bg-white">
                                        <td
                                          colSpan={isOrderEditable ? 6 : 5}
                                          className="px-3 pb-2 text-[11px] text-muted-foreground"
                                        >
                                          {[
                                            (item.serviceEmployeeNames?.length ||
                                              item.serviceEmployeeName) &&
                                              `Nhân viên phục vụ: ${
                                                item.serviceEmployeeNames?.length
                                                  ? item.serviceEmployeeNames.join(", ")
                                                  : item.serviceEmployeeName
                                              }`,
                                            item.consultantName &&
                                              `Tư vấn: ${item.consultantName}`,
                                            item.salesName &&
                                              `Bán hàng: ${item.salesName}`,
                                            item.referralName &&
                                              `Giới thiệu: ${item.referralName}`,
                                          ]
                                            .filter(Boolean)
                                            .join(" · ")}
                                        </td>
                                      </tr>
                                    )}
                                  </Fragment>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                </CollapsibleContent>
              </div>
            </Collapsible>

            {/* Service Cards Section */}
            <Collapsible open={isCardsOpen} onOpenChange={setIsCardsOpen}>
              <div className="bg-card rounded-xl border shadow-sm">
                <CollapsibleTrigger asChild>
                  <div className="p-4 border-b flex items-center justify-between cursor-pointer hover:bg-muted/50">
                    <div className="flex items-center gap-2">
                      {isCardsOpen ? (
                        <ChevronDown className="w-4 h-4 text-muted-foreground" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-muted-foreground" />
                      )}
                      <CreditCard className="w-5 h-5 text-emerald-600" />
                      <h2 className="font-semibold">Thẻ dịch vụ sử dụng</h2>
                      <Badge variant="secondary" className="ml-2">
                        {state.voucher_infor.times.length +
                          state.voucher_infor.combo.length +
                          state.voucher_infor.money.length}
                      </Badge>
                    </div>
                    {isOrderEditable && state.customer.id > 0 && (
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsServiceCardsOpen(true);
                          }}
                        >
                          <Plus className="w-4 h-4 mr-2" />
                          Chọn thẻ
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            openMoneyModal("add");
                          }}
                        >
                          <Plus className="w-4 h-4 mr-2" />
                          Thẻ tiền
                        </Button>
                      </div>
                    )}
                  </div>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="p-4">
                    {state.voucher_infor.times.length === 0 &&
                    state.voucher_infor.combo.length === 0 &&
                    state.voucher_infor.money.length === 0 ? (
                      <div className="text-center py-8">
                        <CreditCard className="h-10 w-10 mx-auto text-muted-foreground/30" />
                        <p className="mt-2 text-sm text-muted-foreground">
                          Chưa có thẻ dịch vụ nào được sử dụng
                        </p>
                        {isOrderEditable && state.customer.id > 0 && (
                          <Button
                            variant="outline"
                            className="mt-3 bg-transparent"
                            size="sm"
                            onClick={() => setIsServiceCardsOpen(true)}
                          >
                            <Plus className="w-4 h-4 mr-2" />
                            Chọn thẻ dịch vụ
                          </Button>
                        )}
                      </div>
                    ) : (
                      <div className="border rounded-lg overflow-hidden">
                        <table className="w-full text-sm table-fixed border-collapse">
                          <colgroup>
                            <col className="w-[18%]" />
                            <col className="w-[32%]" />
                            <col className="w-[18%]" />
                            <col className="w-[20%]" />
                            {isOrderEditable && <col className="w-[80px]" />}
                          </colgroup>
                          <thead className="bg-muted/50 text-[11px] font-semibold text-muted-foreground">
                            <tr>
                              <th className="px-3 py-2 text-left">Loại thẻ</th>
                              <th className="px-3 py-2 text-left">
                                Tên thẻ / Dịch vụ
                              </th>
                              <th className="px-3 py-2 text-left">ID Thẻ</th>
                              <th className="px-3 py-2 text-left">
                                Số lượng / Số tiền
                              </th>
                              {isOrderEditable && (
                                <th className="px-3 py-2 text-right">
                                  Thao tác
                                </th>
                              )}
                            </tr>
                          </thead>
                          <tbody className="border-t">
                            {state.voucher_infor.money.map((entry, index) => (
                              <tr key={`money-${index}`} className="bg-white">
                                <td className="px-3 py-2 text-emerald-700 font-medium text-xs">
                                  Thẻ tiền
                                </td>
                                <td className="px-3 py-2">
                                  <div className="text-xs font-medium text-gray-700 truncate">
                                    {entry.voucher_name ||
                                      `Thẻ tiền #${entry.customer_voucher_id || "-"}`}
                                  </div>
                                </td>
                                <td className="px-3 py-2">
                                  <span className="text-xs font-semibold">
                                    {entry.customer_voucher_id || "-"}
                                  </span>
                                </td>
                                <td className="px-3 py-2">
                                  <span className="text-xs font-semibold text-emerald-700">
                                    {formatCurrency(entry.amount || 0)}
                                  </span>
                                </td>
                                {isOrderEditable && (
                                  <td className="px-3 py-2 text-right">
                                    <div className="flex justify-end gap-1">
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        className="h-7 w-7 p-0"
                                        onClick={() =>
                                          openMoneyModal("edit", index)
                                        }
                                      >
                                        <Pencil className="w-3 h-3" />
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        className="h-7 w-7 p-0 text-rose-600"
                                        onClick={() =>
                                          handleRemoveVoucherMoney(index)
                                        }
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </Button>
                                    </div>
                                  </td>
                                )}
                              </tr>
                            ))}

                            {Array.from(
                              new Map(
                                state.voucher_infor.times.map((entry, index) => [
                                  entry.customer_voucher_id,
                                  { entry, index },
                                ]),
                              ).values(),
                            ).map(({ entry, index: entryIndex }) => {
                              const totalQty = (entry.usage_items || []).reduce(
                                (sum, item) => sum + (item.qty || 0),
                                0,
                              );
                              const staffLabel = formatEmployeeList(
                                Array.from(
                                  new Set(
                                    (entry.usage_items || []).flatMap((item) =>
                                      Array.isArray(item.service_employee_names)
                                        ? item.service_employee_names
                                        : item.service_employee_name
                                          ? [item.service_employee_name]
                                          : [],
                                    ),
                                  ),
                                ),
                              );
                              return (
                                <Fragment key={`times-${entry.customer_voucher_id || entryIndex}`}>
                                  <tr className="bg-white">
                                    <td className="px-3 py-2 text-purple-700 font-medium text-xs">
                                      Thẻ lượt
                                    </td>
                                    <td className="px-3 py-2">
                                      <div className="text-xs font-medium text-gray-700 truncate">
                                        {entry.voucher_name ||
                                          `Thẻ #${entry.customer_voucher_id}`}
                                      </div>
                                    </td>
                                    <td className="px-3 py-2">
                                      <span className="text-xs font-semibold">
                                        {entry.customer_voucher_id || "-"}
                                      </span>
                                    </td>
                                    <td className="px-3 py-2">
                                      <span className="font-semibold text-xs">
                                        {totalQty}
                                      </span>
                                    </td>
                                    {isOrderEditable && (
                                      <td className="px-3 py-2 text-right">
                                        <div className="flex justify-end gap-1">
                                          <Button
                                            size="sm"
                                            variant="ghost"
                                            className="h-7 w-7 p-0"
                                            onClick={() =>
                                              openVoucherUsageModal(
                                                "times",
                                                entryIndex,
                                              )
                                            }
                                          >
                                            <Pencil className="w-3 h-3" />
                                          </Button>
                                          <Button
                                            size="sm"
                                            variant="ghost"
                                            className="h-7 w-7 p-0 text-rose-600"
                                            onClick={() =>
                                              handleRemoveUsageEntry(
                                                "times",
                                                entryIndex,
                                              )
                                            }
                                          >
                                            <Trash2 className="w-3 h-3" />
                                          </Button>
                                        </div>
                                      </td>
                                    )}
                                  </tr>
                                  {staffLabel && (
                                    <tr className="bg-muted/30 text-[11px] text-muted-foreground">
                                      <td
                                        className="px-3 py-1"
                                        colSpan={isOrderEditable ? 5 : 4}
                                      >
                                        Phục vụ: {staffLabel}
                                      </td>
                                    </tr>
                                  )}
                                </Fragment>
                              );
                            })}

                            {state.voucher_infor.combo.map((entry, entryIndex) =>
                              (entry.usage_items || []).map((item, itemIndex) => {
                                const serviceLabel =
                                  item.service_name ||
                                  (Number.isFinite(item.service_id)
                                    ? `Dịch vụ #${item.service_id}`
                                    : "-");
                                const comboStaffLabel = formatEmployeeList(
                                  Array.from(
                                    new Set(
                                      Array.isArray(item.service_employee_names)
                                        ? item.service_employee_names
                                        : item.service_employee_name
                                          ? [item.service_employee_name]
                                          : [],
                                    ),
                                  ),
                                );
                                return (
                                  <Fragment key={`combo-${entryIndex}-${itemIndex}`}>
                                    <tr className="bg-white">
                                      <td className="px-3 py-2 text-blue-700 font-medium text-xs">
                                        Thẻ combo
                                      </td>
                                      <td className="px-3 py-2">
                                        <div className="text-xs font-medium text-gray-700 truncate">
                                          {serviceLabel}
                                        </div>
                                      </td>
                                      <td className="px-3 py-2">
                                        <span className="text-xs font-semibold">
                                          {entry.customer_voucher_id || "-"}
                                        </span>
                                      </td>
                                      <td className="px-3 py-2">
                                        <span className="font-semibold text-xs">
                                          {item.qty || 0}
                                        </span>
                                      </td>
                                      {isOrderEditable && (
                                        <td className="px-3 py-2 text-right">
                                          <div className="flex justify-end gap-1">
                                            <Button
                                              size="sm"
                                              variant="ghost"
                                              className="h-7 w-7 p-0"
                                              onClick={() =>
                                                openVoucherUsageModal(
                                                  "combo",
                                                  entryIndex,
                                                )
                                              }
                                            >
                                              <Pencil className="w-3 h-3" />
                                            </Button>
                                            <Button
                                              size="sm"
                                              variant="ghost"
                                              className="h-7 w-7 p-0 text-rose-600"
                                              onClick={() =>
                                                handleRemoveUsageItem(
                                                  "combo",
                                                  entryIndex,
                                                  itemIndex,
                                                )
                                              }
                                            >
                                              <X className="w-3 h-3" />
                                            </Button>
                                          </div>
                                        </td>
                                      )}
                                    </tr>
                                    {comboStaffLabel && (
                                      <tr className="bg-muted/30 text-[11px] text-muted-foreground">
                                        <td
                                          className="px-3 py-1"
                                          colSpan={isOrderEditable ? 5 : 4}
                                        >
                                          Nhân viên: {comboStaffLabel}
                                        </td>
                                      </tr>
                                    )}
                                  </Fragment>
                                );
                              }),
                            )}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </CollapsibleContent>
              </div>
            </Collapsible>

            {/* Discount Section */}
            <Collapsible open={isDiscountOpen} onOpenChange={setIsDiscountOpen}>
              <div className="bg-card rounded-xl border shadow-sm">
                <CollapsibleTrigger asChild>
                  <div className="p-4 border-b flex items-center justify-between cursor-pointer hover:bg-muted/50">
                    <div className="flex items-center gap-2">
                      {isDiscountOpen ? (
                        <ChevronDown className="w-4 h-4 text-muted-foreground" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-muted-foreground" />
                      )}
                      <Percent className="w-5 h-5 text-amber-600" />
                      <h2 className="font-semibold">Giảm giá & Coupon</h2>
                    </div>
                  </div>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="p-4 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-sm">Giảm giá theo dòng</Label>
                        <div className="rounded-lg border bg-muted/40 px-3 py-2">
                          <p className="text-sm font-semibold text-foreground">
                            {formatCurrency(state.order.line_discount_total || 0)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Được tính tự động từ giảm giá của từng sản phẩm/dịch vụ.
                          </p>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm">Giảm giá theo đơn</Label>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 rounded-lg border px-3 py-2 bg-muted/40">
                            <p className="text-sm font-semibold text-foreground">
                              {formatCurrency(
                                state.order.order_discount_total || 0,
                              )}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {state.order.order_discount_rate
                                ? `${state.order.order_discount_rate}%`
                                : "Nhập số tiền hoặc %"}
                            </p>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={!isOrderEditable}
                            onClick={() => setIsOrderDiscountModalOpen(true)}
                          >
                            Chọn
                          </Button>
                        </div>
                      </div>
                    </div>

                    <Separator />

                    {shouldShowPersistedPaymentHistory && (
                      <>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-semibold">
                              Lịch sử thanh toán (hệ thống)
                            </span>
                            <span className="text-[11px] text-muted-foreground">
                              {paymentHistory.length} lần
                            </span>
                          </div>
                          <div className="space-y-1.5 text-xs text-muted-foreground">
                            {paymentHistory.map((entry) => (
                              <div
                                key={entry.id}
                                className="flex items-center justify-between rounded-lg border bg-muted/30 px-3 py-2"
                              >
                                <div className="flex flex-col gap-0.5">
                                  <span className="font-medium text-foreground">
                                    {entry.label}
                                  </span>
                                  {entry.ref_code && (
                                    <span>Mã: {entry.ref_code}</span>
                                  )}
                                  {entry.receiver_bank_name && (
                                    <span>
                                      TK nhận: {entry.receiver_bank_name} -{" "}
                                      {entry.receiver_account_number || "-"} -{" "}
                                      {entry.receiver_account_name || "-"}
                                    </span>
                                  )}
                                  {entry.transfer_at && (
                                    <span>
                                      Chuyển khoản lúc:{" "}
                                      {getDateTime(entry.transfer_at, "datetime")}
                                    </span>
                                  )}
                                  {entry.created_date && (
                                    <span>
                                      Ngày:{" "}
                                      {getDateTime(
                                        entry.created_date,
                                        "datetime",
                                      )}
                                    </span>
                                  )}
                                  {hasPaymentStatus(entry.payment_status) && (
                                    <span>
                                      Trạng thái:{" "}
                                      {isCancelledPaymentStatus(
                                        entry.payment_status,
                                      )
                                        ? "Đã hủy"
                                        : isPaidPaymentStatus(
                                              entry.payment_status,
                                            )
                                          ? "Hoàn thành"
                                          : "Chưa thanh toán"}
                                    </span>
                                  )}
                                  {entry.debt_status !== undefined && (
                                    <span>
                                      Công nợ:{" "}
                                      {entry.debt_status === DebtStatus.Yes
                                        ? "Còn nợ"
                                        : "Không nợ"}
                                    </span>
                                  )}
                                </div>
                                <span className="font-semibold text-foreground">
                                  {formatCurrency(entry.amount)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                        <Separator />
                      </>
                    )}

                    <div className="space-y-2">
                      <Label className="text-sm flex items-center gap-2">
                        <Tag className="w-4 h-4" />
                        Mã Coupon
                      </Label>
                      <div className="flex items-center gap-2 p-3 bg-amber-50 rounded-lg border border-amber-200">
                        <Tag className="w-4 h-4 text-amber-600" />
                        <div className="flex-1">
                          <p className="font-medium text-amber-800">
                            {state.order.coupon_code || "Chưa chọn coupon"}
                          </p>
                          <p className="text-xs text-amber-600">
                            {state.order.coupon_code
                              ? `Giảm ${formatCurrency(state.order.coupon_discount_total || 0)}`
                              : "Chọn coupon để áp dụng giảm giá"}
                          </p>
                        </div>
                        {state.order.coupon_code && isOrderEditable && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-rose-600 hover:bg-rose-50"
                            onClick={handleRemoveCoupon}
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={!isOrderEditable}
                          onClick={() => setIsCouponModalOpen(true)}
                        >
                          {state.order.coupon_code ? "Đổi" : "Chọn"}
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-sm">Thuế</Label>
                        <NumberInput
                          value={state.order.tax_total || 0}
                          onChange={(val) => orderPatch({ tax_total: val })}
                          isMoney
                          disabled={!isOrderEditable}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm">Phụ phí</Label>
                        <NumberInput
                          value={state.order.fee_total || 0}
                          onChange={(val) => orderPatch({ fee_total: val })}
                          isMoney
                          disabled={!isOrderEditable}
                        />
                      </div>
                    </div>
                  </div>
                </CollapsibleContent>
              </div>
            </Collapsible>
          </div>

          {/* Right Column - Summary & Payment */}
          <div className="space-y-4">
            {/* Customer Info */}
            <div className="bg-card rounded-xl border shadow-sm p-4">
              <div className="flex items-center gap-2 mb-3">
                <User className="w-4 h-4 text-primary" />
                <h3 className="font-semibold text-sm">Thông tin khách hàng</h3>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl flex items-center justify-center">
                  <span className="text-white font-bold text-sm">
                    {getInitials(orderDetails.full_name || customer?.full_name)}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-semibold text-sm truncate">
                    {orderDetails.full_name ||
                      customer?.full_name ||
                      "Khách lẻ"}
                  </h4>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
                    <Phone className="w-3 h-3" />
                    {orderDetails.phone_number || customer?.phone_number || "-"}
                  </div>
                </div>
              </div>
            </div>

            {/* Order Summary */}
            <div className="bg-gradient-to-br from-primary/5 to-primary/10 rounded-xl border border-primary/20 p-3">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5">
                  <DollarSign className="w-3.5 h-3.5 text-primary" />
                  <h3 className="font-semibold text-sm">Tổng kết đơn hàng</h3>
                </div>
                <span className="font-bold text-base text-primary tabular-nums">
                  {formatCurrency(state.order.grand_total || 0)}
                </span>
              </div>
              <div className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tạm tính</span>
                  <span>{formatCurrency(state.order.subtotal || 0)}</span>
                </div>
                {(state.order.line_discount_total || 0) > 0 && (
                  <div className="flex justify-between text-rose-600">
                    <span>Giảm giá dòng</span>
                    <span>-{formatCurrency(state.order.line_discount_total || 0)}</span>
                  </div>
                )}
                {(state.order.order_discount_total || 0) > 0 && (
                  <div className="flex justify-between text-rose-600">
                    <span>Giảm giá đơn</span>
                    <span>-{formatCurrency(state.order.order_discount_total || 0)}</span>
                  </div>
                )}
                {(state.order.coupon_discount_total || 0) > 0 && (
                  <div className="flex justify-between text-amber-600">
                    <span>Giảm coupon</span>
                    <span>-{formatCurrency(state.order.coupon_discount_total || 0)}</span>
                  </div>
                )}
                {moneyCardReduce > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Trừ thẻ tiền</span>
                    <span>-{formatCurrency(moneyCardReduce)}</span>
                  </div>
                )}
                {(state.order.tax_total || 0) > 0 && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Thuế</span>
                    <span>+{formatCurrency(state.order.tax_total || 0)}</span>
                  </div>
                )}
                {(state.order.fee_total || 0) > 0 && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Phụ phí</span>
                    <span>+{formatCurrency(state.order.fee_total || 0)}</span>
                  </div>
                )}
                {moneyCardReduce > 0 && (
                  <div className="flex justify-between text-emerald-700 mt-1 pt-1 border-t border-primary/15">
                    <span>Sau khi trừ thẻ tiền</span>
                    <span className="font-semibold">{formatCurrency(grandTotalAfterCards)}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Payment Section */}
            <Collapsible open={isPaymentOpen} onOpenChange={setIsPaymentOpen}>
              <div className="bg-card rounded-xl border shadow-sm">
                <CollapsibleTrigger asChild>
                  <div className="px-4 py-3 border-b flex items-center gap-3 cursor-pointer hover:bg-muted/30 transition-colors select-none">
                    <div className="flex items-center gap-2 shrink-0">
                      {isPaymentOpen ? (
                        <ChevronDown className="w-4 h-4 text-muted-foreground" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-muted-foreground" />
                      )}
                      <Banknote className="w-4 h-4 text-blue-600" />
                      <h3 className="font-semibold text-sm">Thanh toán</h3>
                    </div>
                    {/* Summary inline — visible even when collapsed */}
                    <div className="flex items-center gap-3 ml-auto text-xs tabular-nums flex-wrap">
                      <span className="text-muted-foreground">
                        Cần:{" "}
                        <span className="font-semibold text-foreground">
                          {formatCurrency(amountDue)}
                        </span>
                      </span>
                      <span className="text-muted-foreground">
                        Đã:{" "}
                        <span className="font-semibold text-emerald-600">
                          {formatCurrency(paidAmount)}
                        </span>
                      </span>
                      <span
                        className={`font-semibold ${
                          remainingToPay > 0 ? "text-rose-600" : "text-emerald-600"
                        }`}
                      >
                        Còn: {formatCurrency(remainingToPay)}
                      </span>
                    </div>
                  </div>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="p-4 space-y-4">
                    {/* ── Form thanh toán nhanh ── */}
                    <div className="rounded-xl border shadow-sm bg-card overflow-hidden divide-y">

                      {/* Row 1: Phương thức + Số tiền + Xác nhận */}
                      <div className="p-3 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                        <div className="space-y-1.5">
                          <Label className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                            Phương thức
                          </Label>
                          <Select
                            value={String(state.payments.method)}
                            onValueChange={(val) => {
                              const method = Number(val) as PaymentMethod;
                              paymentsPatch({
                                method,
                                ...(requiresReceiverAccount(method)
                                  ? buildTransferMeta(method, state.payments)
                                  : {
                                      receiver_branch_id: undefined,
                                      receiver_branch_bank_account_id: undefined,
                                      receiver_bank_name: "",
                                      receiver_account_number: "",
                                      receiver_account_name: "",
                                      transfer_at: undefined,
                                    }),
                              });
                            }}
                            disabled={!isPaymentEditable}
                          >
                            <SelectTrigger className="bg-background border shadow-sm h-9">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {paymentMethods.map((method) => (
                                <SelectItem
                                  key={method.value}
                                  value={String(method.value)}
                                >
                                  <div className="flex items-center gap-2">
                                    <method.icon className="w-4 h-4" />
                                    {method.label}
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-1.5">
                          <Label className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                            Khách thanh toán thêm
                          </Label>
                          <NumberInput
                            value={paymentInput}
                            onChange={(val) => setPaymentInput(val)}
                            isMoney
                            disabled={!isPaymentEditable}
                            className="h-9 border shadow-sm bg-background"
                          />
                          <p className="text-[11px] text-muted-foreground">
                            Nhập số tiền khách trả trong lần cập nhật này.
                          </p>
                        </div>

                        <div className="flex flex-col items-stretch gap-1.5">
                          <div className="flex flex-wrap gap-1">
                            {quickPaymentAmounts.slice(0, 3).map((amount, index) => (
                              <Button
                                key={`${amount}-${index}`}
                                variant="outline"
                                size="sm"
                                className="h-6 rounded-full bg-background px-2 text-[11px] border shadow-sm"
                                disabled={!isPaymentEditable}
                                onClick={() => setPaymentInput(amount)}
                              >
                                {formatCurrency(amount)}
                              </Button>
                            ))}
                          </div>
                          <Button
                            className="w-full bg-primary h-9"
                            variant="default"
                            disabled={!isPaymentEditable || paymentInput <= 0}
                            onClick={() =>
                              handleAddPaymentEntry({
                                method: state.payments.method || PaymentMethod.Cash,
                                amount: paymentInput,
                                ref_code: state.payments.ref_code || "",
                                ...(requiresReceiverAccount(state.payments.method)
                                  ? buildTransferMeta(state.payments.method, state.payments)
                                  : {}),
                              })
                            }
                          >
                            Xác nhận
                          </Button>
                        </div>
                      </div>

                      {/* Row 2: Mã giao dịch + Tiền khách đưa */}
                      <div className="p-3 grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                            Mã giao dịch
                          </Label>
                          <Input
                            value={state.payments.ref_code || ""}
                            onChange={(event) =>
                              paymentsPatch({ ref_code: event.target.value })
                            }
                            placeholder="VD: VCB-20260207-001"
                            disabled={!isPaymentEditable}
                            className="bg-background h-9 text-sm border shadow-sm"
                          />
                        </div>

                        {canEditPaidTotalDirectly && (
                          <div className="space-y-1.5">
                            <Label className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                              Tiền khách đưa
                            </Label>
                            <NumberInput
                              value={paidTotal}
                              onChange={handlePaidTotalInputChange}
                              isMoney
                              disabled={!isPaymentEditable}
                              className="h-9 border shadow-sm bg-background"
                            />
                            {hasSingleEditablePaymentRow && (
                              <p className="text-[11px] text-muted-foreground">
                                Sửa tại đây sẽ cập nhật dòng thanh toán hiện có.
                              </p>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Row 3: Tài khoản nhận + Thời gian CK — chỉ khi chuyển khoản */}
                      {requiresReceiverAccount(state.payments.method) && (
                        <div className="p-3 grid grid-cols-2 gap-3">
                          <div className="space-y-1.5">
                            <Label className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                              Tài khoản nhận
                            </Label>
                            <Select
                              value={
                                state.payments.receiver_branch_bank_account_id
                                  ? String(state.payments.receiver_branch_bank_account_id)
                                  : undefined
                              }
                              onValueChange={(value) => {
                                const selected = receiverBankAccounts.find(
                                  (account) => account.id === Number(value),
                                );
                                paymentsPatch({
                                  receiver_branch_id: receiverBranchId,
                                  receiver_branch_bank_account_id: selected?.id,
                                  receiver_bank_name: selected?.bank_name || "",
                                  receiver_account_number: selected?.account_number || "",
                                  receiver_account_name: selected?.account_name || "",
                                });
                              }}
                              disabled={!isPaymentEditable || !receiverBankAccounts.length}
                            >
                              <SelectTrigger className="bg-background h-9 text-sm border shadow-sm min-w-0">
                                <SelectValue placeholder="Chọn tài khoản nhận" />
                              </SelectTrigger>
                              <SelectContent>
                                {receiverBankAccounts.map((account) => (
                                  <SelectItem key={account.id} value={String(account.id)}>
                                    {account.bank_name} -{" "}
                                    {account.account_number || "-"} -{" "}
                                    {account.account_name || "-"}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                              Thời gian CK
                            </Label>
                            <Input
                              type="datetime-local"
                              value={toDateTimeLocalValue(state.payments.transfer_at)}
                              onChange={(event) =>
                                paymentsPatch({
                                  transfer_at: toIsoDateTime(event.target.value),
                                })
                              }
                              disabled={!isPaymentEditable}
                              className="bg-background h-9 text-sm border shadow-sm"
                            />
                          </div>
                        </div>
                      )}

                      {hasEditablePaymentRows && (
                        <div className="px-3 py-2 bg-amber-50 text-xs text-amber-800 border-amber-100">
                          {isAdjustmentMode
                            ? hasSingleEditablePaymentRow
                              ? "Đây là lần thanh toán hiện tại của đơn. Sửa trực tiếp ở ô tiền khách đưa hoặc tại dòng bên dưới."
                              : "Đây là các lần thanh toán hiện tại của đơn. Chỉnh số tiền ở từng dòng bên dưới."
                            : hasSingleEditablePaymentRow
                              ? "Đơn đang có 1 lần thanh toán — có thể sửa ngay ở ô tiền khách đưa hoặc chỉnh trực tiếp tại dòng bên dưới."
                              : "Đơn đang dùng nhiều lần thanh toán — chỉnh số tiền ở từng dòng bên dưới."}
                        </div>
                      )}
                    </div>


                    {/* ── Bảng lịch sử thanh toán ── */}
                    <div className="rounded-xl border overflow-hidden">
                      {/* Table header toolbar */}
                      <div className="flex items-center justify-between px-4 py-2.5 bg-muted/30 border-b">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold text-foreground">
                            Cập nhật thanh toán
                          </p>
                          <Badge
                            variant="secondary"
                            className="rounded-full bg-background px-2 py-0.5 text-[10px]"
                          >
                            {paymentEntries.length} lần
                          </Badge>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 bg-background text-xs px-2.5"
                          disabled={!isPaymentEditable}
                          onClick={() => {
                            const amount = paymentInput || remainingToPay;
                            handleAddPaymentEntry({
                              method:
                                state.payments.method || PaymentMethod.Cash,
                              amount,
                              ref_code: "",
                              ...(requiresReceiverAccount(
                                state.payments.method,
                              )
                                ? buildTransferMeta(
                                    state.payments.method,
                                    state.payments,
                                  )
                                : {}),
                            });
                          }}
                        >
                          <Plus className="w-3.5 h-3.5 mr-1" />
                          Thêm dòng
                        </Button>
                      </div>

                      {paymentEntries.length === 0 ? (
                        <div className="px-4 py-6 text-sm text-center text-muted-foreground bg-background">
                          Chưa có lần thanh toán nào, thêm mới để ghi nhận.
                        </div>
                      ) : (
                        <div className="overflow-x-auto bg-background">
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="border-b bg-muted/10">
                                <th className="text-left px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                  Phương thức
                                </th>
                                <th className="text-left px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground w-[160px]">
                                  Số tiền
                                </th>
                                <th className="text-left px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                  Mã giao dịch
                                </th>
                                <th className="text-left px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground w-[140px]">
                                  Ngày ghi nhận
                                </th>
                                {isPaymentEditable && (
                                  <th className="px-3 py-2 w-[52px]" />
                                )}
                              </tr>
                            </thead>
                            <tbody className="divide-y">
                              {paymentEntries.map((payment, index) => (
                                <Fragment
                                  key={`${payment.ref_code || "payment"}-${payment.method}-${payment.amount}-${index}`}
                                >
                                  <tr className="hover:bg-muted/10 transition-colors">
                                    <td className="px-3 py-1.5">
                                      <Select
                                        value={String(payment.method)}
                                        onValueChange={(val) => {
                                          const method = Number(
                                            val,
                                          ) as PaymentMethod;
                                          handlePaymentEntryChange(index, {
                                            method,
                                            ...(requiresReceiverAccount(method)
                                              ? buildTransferMeta(
                                                  method,
                                                  payment,
                                                )
                                              : {
                                                  receiver_branch_id: undefined,
                                                  receiver_branch_bank_account_id:
                                                    undefined,
                                                  receiver_bank_name: "",
                                                  receiver_account_number: "",
                                                  receiver_account_name: "",
                                                  transfer_at: undefined,
                                                }),
                                          });
                                        }}
                                        disabled={!isPaymentEditable}
                                      >
                                        <SelectTrigger className="h-8 bg-card text-xs">
                                          <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                          {paymentMethods
                                            .filter(
                                              (m) =>
                                                m.value !==
                                                PaymentMethod.Multiple,
                                            )
                                            .map((method) => (
                                              <SelectItem
                                                key={method.value}
                                                value={String(method.value)}
                                              >
                                                <div className="flex items-center gap-2">
                                                  <method.icon className="w-4 h-4" />
                                                  {method.label}
                                                </div>
                                              </SelectItem>
                                            ))}
                                        </SelectContent>
                                      </Select>
                                    </td>
                                    <td className="px-3 py-1.5">
                                      <NumberInput
                                        value={payment.amount || 0}
                                        onChange={(val) =>
                                          handlePaymentEntryChange(index, {
                                            amount: val,
                                          })
                                        }
                                        className="h-8 w-full text-xs"
                                        isMoney
                                        disabled={!isPaymentEditable}
                                      />
                                    </td>
                                    <td className="px-3 py-1.5">
                                      <Input
                                        value={payment.ref_code || ""}
                                        onChange={(event) =>
                                          handlePaymentEntryChange(index, {
                                            ref_code: event.target.value,
                                          })
                                        }
                                        placeholder="VD: VCB-001"
                                        disabled={!isPaymentEditable}
                                        className="h-8 bg-card text-xs"
                                      />
                                    </td>
                                    <td className="px-3 py-1.5 text-[11px] text-muted-foreground whitespace-nowrap">
                                      {(payment as any).created_date
                                        ? getDateTime(
                                            (payment as any).created_date,
                                            "datetime",
                                          )
                                        : "—"}
                                    </td>
                                    {isPaymentEditable && (
                                      <td className="px-3 py-1.5 text-right">
                                        <Button
                                          size="sm"
                                          variant="ghost"
                                          className="h-7 w-7 p-0 text-rose-500 hover:bg-rose-50 hover:text-rose-700"
                                          onClick={() =>
                                            handleRemovePaymentEntry(index)
                                          }
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </Button>
                                      </td>
                                    )}
                                  </tr>
                                  {requiresReceiverAccount(payment.method) && (
                                    <tr className="bg-muted/5">
                                      <td
                                        colSpan={isPaymentEditable ? 5 : 4}
                                        className="px-3 pb-2.5 pt-1"
                                      >
                                        <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                                          <div className="space-y-1">
                                            <Label className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                                              Tài khoản nhận
                                            </Label>
                                            <Select
                                              value={
                                                payment.receiver_branch_bank_account_id
                                                  ? String(
                                                      payment.receiver_branch_bank_account_id,
                                                    )
                                                  : undefined
                                              }
                                              onValueChange={(value) => {
                                                const selected =
                                                  receiverBankAccounts.find(
                                                    (account) =>
                                                      account.id ===
                                                      Number(value),
                                                  );
                                                handlePaymentEntryChange(
                                                  index,
                                                  {
                                                    receiver_branch_id:
                                                      receiverBranchId,
                                                    receiver_branch_bank_account_id:
                                                      selected?.id,
                                                    receiver_bank_name:
                                                      selected?.bank_name || "",
                                                    receiver_account_number:
                                                      selected?.account_number ||
                                                      "",
                                                    receiver_account_name:
                                                      selected?.account_name ||
                                                      "",
                                                  },
                                                );
                                              }}
                                              disabled={
                                                !isPaymentEditable ||
                                                !receiverBankAccounts.length
                                              }
                                            >
                                              <SelectTrigger className="h-8 bg-card text-xs">
                                                <SelectValue placeholder="Chọn tài khoản nhận" />
                                              </SelectTrigger>
                                              <SelectContent>
                                                {receiverBankAccounts.map(
                                                  (account) => (
                                                    <SelectItem
                                                      key={account.id}
                                                      value={String(account.id)}
                                                    >
                                                      {account.bank_name} -{" "}
                                                      {account.account_number ||
                                                        "-"}{" "}
                                                      -{" "}
                                                      {account.account_name ||
                                                        "-"}
                                                    </SelectItem>
                                                  ),
                                                )}
                                              </SelectContent>
                                            </Select>
                                          </div>
                                          <div className="space-y-1">
                                            <Label className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                                              Thời gian chuyển khoản
                                            </Label>
                                            <Input
                                              type="datetime-local"
                                              value={toDateTimeLocalValue(
                                                payment.transfer_at,
                                              )}
                                              onChange={(event) =>
                                                handlePaymentEntryChange(
                                                  index,
                                                  {
                                                    transfer_at: toIsoDateTime(
                                                      event.target.value,
                                                    ),
                                                  },
                                                )
                                              }
                                              disabled={!isPaymentEditable}
                                              className="h-8 bg-card text-xs"
                                            />
                                          </div>
                                        </div>
                                      </td>
                                    </tr>
                                  )}
                                </Fragment>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}

                      {/* Footer: Còn lại */}
                      <div className="flex items-center justify-between px-4 py-2.5 border-t bg-muted/20">
                        <span className="text-sm font-medium text-muted-foreground">
                          Còn lại sau ghi nhận
                        </span>
                        <span
                          className={`font-bold text-lg tabular-nums ${
                            remainingBalance > 0
                              ? "text-rose-600"
                              : "text-emerald-600"
                          }`}
                        >
                          {formatCurrency(remainingBalance)}
                        </span>
                      </div>
                    </div>
                  </div>
                </CollapsibleContent>
              </div>
            </Collapsible>

            {/* Note */}
            <div className="bg-card rounded-xl border shadow-sm p-4">
              <Label className="text-sm">Ghi chú đơn hàng</Label>
              <textarea
                value={state.order.note || ""}
                onChange={(e) => orderPatch({ note: e.target.value })}
                placeholder="Nhập ghi chú..."
                disabled={!isOrderEditable || isAdjustmentMode}
                className="mt-2 w-full h-20 rounded-md border border-input bg-background px-3 py-2 text-sm resize-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
          </div>
        </div>
      </div>

      <Dialog
        open={isAdjustmentModalOpen}
        onOpenChange={setIsAdjustmentModalOpen}
      >
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Điều chỉnh đơn đã hoàn thành</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              Thay đổi sẽ tạo phiếu điều chỉnh và có thể cần kế toán duyệt trước
              khi áp dụng.
            </div>
            {isPendingApproval && (
              <div className="rounded-lg border border-amber-200 bg-amber-100/60 p-3 text-xs text-amber-800">
                Phiếu điều chỉnh đang chờ duyệt, vui lòng không thao tác tiếp.
              </div>
            )}
            {(adjustmentResult?.warning || adjustmentResult?.errorCode) && (
              <div className="rounded-lg border border-amber-200 bg-amber-100/60 p-3 text-xs text-amber-800">
                {adjustmentResult?.warning && (
                  <div>{adjustmentResult.warning}</div>
                )}
                {adjustmentResult?.errorCode && (
                  <div className="mt-1">
                    Mã lỗi: {adjustmentResult.errorCode}
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs">Lý do điều chỉnh *</Label>
                <textarea
                  value={adjustmentReason}
                  onChange={(e) => setAdjustmentReason(e.target.value)}
                  placeholder="Nhập lý do điều chỉnh..."
                  disabled={!isOrderEditable}
                  className="w-full h-24 rounded-md border border-input bg-background px-3 py-2 text-sm resize-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">
                    Phương thức thanh toán ưu tiên
                  </Label>
                  <Select
                    value={
                      typeof preferredPaymentMethod === "number"
                        ? String(preferredPaymentMethod)
                        : ""
                    }
                    onValueChange={(val) =>
                      setPreferredPaymentMethod(Number(val) as PaymentMethod)
                    }
                    disabled={!isOrderEditable}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Chọn phương thức" />
                    </SelectTrigger>
                    <SelectContent>
                      {paymentMethods.map((method) => (
                        <SelectItem
                          key={method.value}
                          value={String(method.value)}
                        >
                          <div className="flex items-center gap-2">
                            <method.icon className="w-4 h-4" />
                            {method.label}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-[11px] text-muted-foreground">
                    Dùng khi phát sinh công nợ hoặc hoàn tiền sau điều chỉnh.
                  </p>
                </div>

                {canForceAdjustment && (
                  <label className="flex items-center gap-2 text-xs text-amber-800">
                    <Checkbox
                      checked={isForceAdjustment}
                      onCheckedChange={(val) =>
                        setIsForceAdjustment(Boolean(val))
                      }
                      disabled={!isOrderEditable}
                    />
                    Cho phép điều chỉnh vượt khóa thời gian
                  </label>
                )}
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setIsAdjustmentModalOpen(false)}
              disabled={isSaving}
            >
              Hủy
            </Button>
            <Button
              className="bg-emerald-600 hover:bg-emerald-700"
              disabled={!isOrderEditable || isSaving || !hasUnsavedChanges}
              onClick={async () => {
                setIsSaving(true);
                try {
                  const success = await submitOrderAdjustment();
                  if (success) {
                    setIsAdjustmentModalOpen(false);
                    router.push("/orders");
                  }
                } finally {
                  setIsSaving(false);
                }
              }}
            >
              {isSaving ? "Đang gửi..." : "Gửi điều chỉnh"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <OrderAdjustmentHistorySheet
        orderId={orderId}
        orderCode={orderDetails?.code}
        open={isAdjustmentHistoryOpen}
        onOpenChange={setIsAdjustmentHistoryOpen}
      />

      {/* Catalog Sheet */}
      <Sheet open={isCatalogOpen} onOpenChange={setIsCatalogOpen}>
        <SheetContent side="right" className="w-full sm:max-w-xl p-0">
          <SheetHeader className="p-4 border-b">
            <SheetTitle>Thêm sản phẩm / dịch vụ</SheetTitle>
          </SheetHeader>
          <Tabs
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as any)}
            className="flex-1"
          >
            <TabsList className="mx-4 mt-2 grid w-[calc(100%-2rem)] grid-cols-2">
              <TabsTrigger value="services" className="justify-center">
                Dịch vụ
              </TabsTrigger>
              <TabsTrigger value="products" className="justify-center">
                Sản phẩm
              </TabsTrigger>
            </TabsList>
            <ScrollArea className="h-[calc(100vh-140px)]">
              <TabsContent value="services" className="p-4 m-0">
                <ServiceList onAdd={handleAddService} />
              </TabsContent>
              <TabsContent value="products" className="p-4 m-0">
                <ProductList onAdd={handleAddProduct} />
              </TabsContent>
            </ScrollArea>
          </Tabs>
        </SheetContent>
      </Sheet>

      {/* Edit Item Modal */}
      <OrderItemEditModal
        open={!!pendingAddItem}
        onOpenChange={(open) => !open && setPendingAddItem(null)}
        item={pendingModalItem}
        onSave={handleConfirmAddItem}
        mode="add"
      />
      <OrderItemEditModal
        open={!!editItem}
        onOpenChange={(open) => !open && setEditItem(null)}
        item={editItem}
        onSave={handleConfirmEditItem}
      />
      {pendingVoucherUsage && (
        <OrderItemEditModal
          open={true}
          onOpenChange={() => setPendingVoucherUsage(null)}
          item={pendingVoucherUsage.item}
          onSave={handleConfirmVoucherUsage}
        />
      )}

      <Dialog
        open={moneyModalState.open}
        onOpenChange={(open) =>
          setMoneyModalState((prev) => ({ ...prev, open }))
        }
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {moneyModalState.mode === "add"
                ? "Thêm thẻ tiền"
                : "Chỉnh sửa thẻ tiền"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs">Thẻ tiền</Label>
              <Select
                value={
                  moneyModalState.customerVoucherId
                    ? String(moneyModalState.customerVoucherId)
                    : undefined
                }
                onValueChange={(value) =>
                  setMoneyModalState((prev) => ({
                    ...prev,
                    customerVoucherId: Number(value),
                  }))
                }
                disabled={!isOrderEditable}
              >
                <SelectTrigger className="h-9">
                  <SelectValue placeholder="Chọn thẻ tiền của khách" />
                </SelectTrigger>
                <SelectContent>
                  {purchasedBalanceCards.map((voucher) => (
                    <SelectItem key={voucher.id} value={String(voucher.id)}>
                      {`${voucher.voucher_name || `Thẻ tiền #${voucher.id}`} - ${formatCurrencyVND(Number(voucher.remaining_balance || 0))}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Số tiền sử dụng</Label>
              <NumberInput
                value={moneyModalState.amount || 0}
                onChange={(val) =>
                  setMoneyModalState((prev) => ({ ...prev, amount: val }))
                }
                isMoney
                disabled={!isOrderEditable}
                className="h-9"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() =>
                setMoneyModalState((prev) => ({ ...prev, open: false }))
              }
            >
              Hủy
            </Button>
            <Button
              className="bg-emerald-600 hover:bg-emerald-700"
              onClick={handleSaveMoneyModal}
              disabled={!isOrderEditable}
            >
              Lưu
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Service Cards Modal */}
      <ServiceCardsModal
        open={isServiceCardsOpen}
        onOpenChange={setIsServiceCardsOpen}
        selectedCustomer={state.customer.id > 0 ? state.customer : null}
        voucherInfor={state.voucher_infor}
        onAddToOrder={handleServiceCardsAddToOrder}
      />

      <OrderDiscountModal
        isOpen={isOrderDiscountModalOpen}
        onClose={() => setIsOrderDiscountModalOpen(false)}
        totalAmount={baseAfterLineDiscount}
        currentDiscountAmount={state.order.order_discount_total || 0}
        currentDiscountPercent={state.order.order_discount_rate || 0}
        onApplyDiscount={handleOrderDiscountApply}
      />

      <CouponSelectionModal
        open={isCouponModalOpen}
        onOpenChange={setIsCouponModalOpen}
        couponBaseAmount={couponBaseAmount}
        eligibleCoupons={couponEligibility.filter((entry) => entry.isEligible)}
        ineligibleCoupons={couponEligibility.filter(
          (entry) => !entry.isEligible,
        )}
        onSelect={applyCouponEntry}
        applyDisabled={!isOrderEditable}
      />

      <OrderEditGuideModal
        open={isGuideModalOpen}
        onOpenChange={setIsGuideModalOpen}
      />
    </div>
  );
}

export default function OrderEditPage() {
  return (
    <ProtectedRoute>
      <Suspense fallback={<Loading />}>
        <OrderFormProvider>
          <OrderEditContent />
        </OrderFormProvider>
      </Suspense>
    </ProtectedRoute>
  );
}
