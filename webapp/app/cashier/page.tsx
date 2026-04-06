"use client";

import { ProtectedRoute } from "@/components/auth/protected-route";
import { CollapsibleCardSection } from "@/components/cashier/collapsible-card-section";
import {
  OrderItemEditModal,
  type OrderItemEditValues,
} from "@/components/cashier/order-item-edit-modal";
import { OrderListing } from "@/components/cashier/order-listing";
import { PendingOrdersDropdown } from "@/components/cashier/pending-orders-dropdown";
import { ProductList } from "@/components/cashier/product-list";
import { ServiceList } from "@/components/cashier/service-list";
import CancelOrderModal from "@/components/modals/cancel-order-modal";
import CustomerInfoModal from "@/components/modals/customer-info-modal";
import { CustomerFormModal } from "@/components/modals/CustomerFormModal";
import EditCustomerInfoModal from "@/components/modals/edit-customer-info-modal";
import { OrderPaymentModal } from "@/components/modals/order-payment-modal";
import PromotionCodeSelectionModal from "@/components/modals/promotion-code-selection-modal";
import { PurchasedCardsInfoModal } from "@/components/modals/purchased-cards-info-modal";
import { ServiceCardSelectionModal } from "@/components/modals/service-card-selection-modal";
import VoucherSelectionModal from "@/components/modals/voucher-selection-modal";
import OrderDiscountModal from "@/components/modals/order-discount-modal";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useAuth } from "@/contexts/auth-context";
import { useBranch } from "@/contexts/branch-context";
import {
  type Customer,
  type CustomerSearchParams,
  getCustomerBranchLabel,
  transformApiCustomer,
} from "@/lib/api/customers";
import {
  getDetail,
  type ICreateOrderResponse,
  type IOrderListItem,
} from "@/lib/api/order";
import type { IProductListItem } from "@/lib/api/product";
import type { IPromotionListItem } from "@/lib/api/promotion";
import type { IServiceListItem } from "@/lib/api/service";
import type { IUsedVoucher, IVoucherItem } from "@/lib/api/voucher";
import {
  DebtStatus,
  OrderItemType,
  OrderStatus,
  PaymentMethod,
} from "@/lib/types/enum";
import { Gender } from "@/lib/types/customer";
import { CardType } from "@/lib/types/voucher";
import { formatCurrencyVND } from "@/lib/utils/currency";
import { mergeUsageEntriesWithLocalMetadata } from "@/components/cashier/service-card-utils";
import {
  useAddOrderVouchers,
  useAddOrderItem,
  useCancelOrder,
  useCompleteOrder,
  useCreateOrder,
  useDeleteOrderItem,
  useGetOrderDetail,
  useOrderOverview,
  useUpdateOrder,
  useUpdateOrderItem,
} from "@/queries/order";
import {
  useCustomer,
  useCustomerCreate,
  useCustomers,
} from "@/queries/useCustomers";
import { useQueryClient } from "@tanstack/react-query";
import {
  Calculator,
  CreditCard,
  Gift,
  Menu,
  Package,
  Plus,
  Search,
  ShoppingCart,
  UserPlus,
} from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useOrderForm } from "../../contexts/order-form-context";
import {
  type OrderItem,
  type VoucherUsageItem,
  transformOrderDataToApiFormat,
} from "../../contexts/reducer";
import { AvailableCards } from "./available-cards";
import { PurchasedCards } from "./purchased-cards";
import { OwnedCards } from "./owned-cards";

const DRAFT_STORAGE_PREFIX = "cashier-order-draft";

const buildDraftKey = (orderId: number, customerId: number) => {
  if (orderId) return `${DRAFT_STORAGE_PREFIX}:order:${orderId}`;
  if (customerId) return `${DRAFT_STORAGE_PREFIX}:customer:${customerId}`;
  return null;
};

const resolveRowVersion = (input?: {
  row_version?: string;
  rowVersion?: string;
}) => input?.row_version ?? input?.rowVersion;

const extractOrderRowVersionFromResponse = (response: any) => {
  const candidates = [
    response?.items,
    response?.items?.data,
    response?.items?.order,
    response?.data,
    response?.order,
  ];
  for (const candidate of candidates) {
    const rowVersion = resolveRowVersion(candidate);
    if (rowVersion) return rowVersion;
  }
  return undefined;
};

const extractApiErrorMessage = (error: any, fallbackMessage: string) =>
  error?.response?.data?.error_message ||
  error?.response?.data?.items?.message ||
  error?.message ||
  fallbackMessage;

const isCashierEditableOrderStatus = (status?: number | null) =>
  status === OrderStatus.Processing;

const isCashierBlockedOrderMessage = (message?: string | null) => {
  const normalized = String(message || "").toLowerCase();
  if (!normalized) return false;

  return [
    "đơn hàng đã được hoàn thành trước đó",
    "đơn hàng đã hoàn thành",
    "đơn này đã hoàn thành",
    "đơn hàng đã bị hủy",
    "đơn hàng đã được hủy",
    "đã hủy, không thể",
    "không thể sử dụng thẻ cho đơn hàng đã hoàn thành",
    "không thể bán thẻ cho đơn hàng đã hoàn thành",
  ].some((pattern) => normalized.includes(pattern));
};

const getCashierBlockedOrderMessage = (
  status?: number | null,
  rawMessage?: string | null,
) => {
  const normalized = String(rawMessage || "").toLowerCase();

  if (
    status === OrderStatus.Completed ||
    normalized.includes("đã được hoàn thành trước đó") ||
    normalized.includes("đã hoàn thành")
  ) {
    return "Đơn này đã hoàn thành trước đó, màn thu ngân đã được làm mới.";
  }

  if (
    status === OrderStatus.Canceled ||
    normalized.includes("đã bị hủy") ||
    normalized.includes("đã được hủy")
  ) {
    return "Đơn này đã bị hủy, màn thu ngân đã được làm mới.";
  }

  if (status === OrderStatus.Pending) {
    return "Đơn này không còn ở trạng thái đang thực hiện. Vui lòng xử lý tiếp ở màn đơn hàng.";
  }

  return "Đơn này không còn ở trạng thái đang thực hiện. Màn thu ngân đã được làm mới.";
};

const buildBlockedOrderSignature = (
  orderId?: number | null,
  status?: number | null,
  rawMessage?: string | null,
) =>
  [
    Number(orderId) || 0,
    typeof status === "number" ? status : "na",
    String(rawMessage || "").toLowerCase(),
  ].join(":");

type PendingAddItem =
  | { kind: "service"; item: IServiceListItem }
  | { kind: "product"; item: IProductListItem }
  | { kind: "voucher"; item: IVoucherItem };

const createClientRequestId = () =>
  `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

type PendingOrderDiscount = {
  amount: number;
  percent: number;
};

type MoneyCardDialogState = {
  mode: "blocked" | "confirm-reset";
  message: string;
};

const buildVoucherInforPayload = (
  state: ReturnType<typeof useOrderForm>["state"],
) => {
  const vouchers = Array.isArray(state.voucher) ? state.voucher : [];
  const amountToUse = Math.max(state.order.money_card_reduce ?? 0, 0);

  const voucherDetailByCustomerId = new Map<
    number,
    (typeof vouchers)[number]
  >();
  vouchers.forEach((voucher) => {
    const customerId =
      voucher.customer_voucher_id ?? voucher.detail?.id ?? voucher.voucher_id;
    if (typeof customerId === "number") {
      voucherDetailByCustomerId.set(customerId, voucher);
    }
  });

  const normalizeMoneyEntries = () => {
    if (!state.voucher_infor.money.length) return [];
    const moneyEntries = state.voucher_infor.money
      .filter((entry) => Number.isFinite(entry.customer_voucher_id))
      .map((entry) => {
        const voucher = voucherDetailByCustomerId.get(
          entry.customer_voucher_id,
        );
        const rowVersion =
          entry.row_version ??
          voucher?.row_version ??
          voucher?.detail?.row_version ??
          voucher?.detail?.rowVersion;
        const expireAt = voucher?.detail?.expire_at ?? (voucher?.detail as any)?.expiry;
        const balance = voucher?.detail?.remaining_balance ?? 0;
        return {
          entry,
          customer_voucher_id: entry.customer_voucher_id,
          rowVersion,
          balance,
          expireAt,
          amount: typeof entry.amount === "number" ? Math.max(0, entry.amount) : undefined,
        };
      })
      .sort((left, right) => {
        const leftExpire = left.expireAt ? new Date(left.expireAt).getTime() : Number.POSITIVE_INFINITY;
        const rightExpire = right.expireAt ? new Date(right.expireAt).getTime() : Number.POSITIVE_INFINITY;
        if (leftExpire !== rightExpire) return leftExpire - rightExpire;
        return left.customer_voucher_id - right.customer_voucher_id;
      });

    const explicitAmountTotal = moneyEntries.reduce(
      (sum, entry) => sum + (entry.amount ?? 0),
      0,
    );
    const shouldRecomputeAmounts =
      !moneyEntries.every((entry) => typeof entry.amount === "number") ||
      Math.abs(explicitAmountTotal - amountToUse) > 0.5;

    let remainingAmount = amountToUse;

    return moneyEntries
      .map((entry) => {
        const amount = shouldRecomputeAmounts
          ? Math.max(0, Math.min(entry.balance, remainingAmount))
          : entry.amount;
        if (shouldRecomputeAmounts) {
          remainingAmount = Math.max(0, remainingAmount - (amount || 0));
        }
        return {
          customer_voucher_id: entry.customer_voucher_id,
          ...(entry.rowVersion ? { row_version: entry.rowVersion } : {}),
          ...(typeof amount === "number" ? { amount } : {}),
        };
      })
      .filter((entry) => !!entry.customer_voucher_id);
  };

  const normalizeUsageEntries = (
    entries: typeof state.voucher_infor.times,
    requireServiceId: boolean,
  ) =>
    entries
      .filter((entry) => Number.isFinite(entry.customer_voucher_id))
      .map((entry) => ({
        customer_voucher_id: entry.customer_voucher_id,
        ...(entry.row_version ? { row_version: entry.row_version } : {}),
        usage_items: entry.usage_items
          .filter((item) => item.qty > 0)
          .filter((item) =>
            requireServiceId ? Number.isFinite(item.service_id) : true,
          )
          .map((item) => ({
            ...(Number.isFinite(item.service_id)
              ? { service_id: item.service_id }
              : requireServiceId ? {} : { service_id: 0 }),
            qty: item.qty,
            ...(Array.isArray((item as any).service_employee_ids) &&
              (item as any).service_employee_ids.length
              ? { service_employee_ids: (item as any).service_employee_ids }
              : typeof (item as any).service_employee_id === "number"
                ? { service_employee_ids: [(item as any).service_employee_id] }
                : {}),
          })),
      }))
      .filter((entry) => entry.usage_items.length > 0);

  const moneyEntries = normalizeMoneyEntries();
  const timesEntries = normalizeUsageEntries(state.voucher_infor.times, false);
  const comboEntries = normalizeUsageEntries(state.voucher_infor.combo, true);

  const voucher_infor = {
    ...(moneyEntries.length ? { money: moneyEntries } : {}),
    ...(comboEntries.length ? { combo: comboEntries } : {}),
    ...(timesEntries.length ? { times: timesEntries } : {}),
  };

  return Object.keys(voucher_infor).length ? voucher_infor : null;
};

const buildOrderFullUpdatePayload = (
  state: ReturnType<typeof useOrderForm>["state"],
  clientRequestId?: string,
  includePaymentInfor = false,
) => {
  const requiresReceiverAccount = (method: PaymentMethod) =>
    method === PaymentMethod.BankTransfer || method === PaymentMethod.CreditCard;
  const basePayload = transformOrderDataToApiFormat(state);
  const payload = {
    order_infor: {
      subtotal: state.order.subtotal ?? 0,
      order_discount_total: state.order.order_discount_total ?? 0,
      coupon_code: state.order.coupon_code || undefined,
      coupon_discount_total: state.order.coupon_discount_total ?? 0,
      tax_total: state.order.tax_total ?? 0,
      fee_total: state.order.fee_total ?? 0,
      grand_total: state.order.grand_total ?? 0,
      paid_total:
        state.voucher_infor.money.length ||
          (state.order.money_card_reduce ?? 0) > 0
          ? 0
          : (state.order.paid_total ?? 0),
      note: state.order.note ?? null,
      ...(clientRequestId ? { client_request_id: clientRequestId } : {}),
      ...(state.order.row_version
        ? { row_version: state.order.row_version }
        : {}),
    },
  };

  if (includePaymentInfor) {
    const paidTotal = state.order.paid_total ?? 0;
    if (paidTotal > 0 || state.payments.debt_status === DebtStatus.Yes) {
      Object.assign(payload, {
        payment_infor: {
          method: state.payments.method,
          ...(state.payments.ref_code
            ? { ref_code: state.payments.ref_code }
            : {}),
          ...(requiresReceiverAccount(state.payments.method)
            ? {
              ...(typeof state.payments.receiver_branch_id === "number"
                ? { receiver_branch_id: state.payments.receiver_branch_id }
                : {}),
              ...(typeof state.payments.receiver_branch_bank_account_id ===
                "number"
                ? {
                  receiver_branch_bank_account_id:
                    state.payments.receiver_branch_bank_account_id,
                }
                : {}),
              ...(state.payments.receiver_bank_name
                ? { receiver_bank_name: state.payments.receiver_bank_name }
                : {}),
              ...(state.payments.receiver_account_number
                ? {
                  receiver_account_number:
                    state.payments.receiver_account_number,
                }
                : {}),
              ...(state.payments.receiver_account_name
                ? { receiver_account_name: state.payments.receiver_account_name }
                : {}),
              ...(state.payments.transfer_at
                ? { transfer_at: state.payments.transfer_at }
                : {}),
            }
            : {}),
          payment_status: state.payments.payment_status,
          debt_status: state.payments.debt_status,
        },
      });
    }
  }

  if (basePayload.items.length) {
    Object.assign(payload, { items: basePayload.items });
  }

  return payload;
};

const syncVoucherEntryRowVersions = <
  T extends { customer_voucher_id: number; row_version?: string },
>(
  entries: T[] = [],
  latestEntries: Array<{
    customer_voucher_id?: number;
    row_version?: string;
    rowVersion?: string;
  }> = [],
) => {
  const latestRowVersionMap = new Map<number, string>();

  latestEntries.forEach((entry) => {
    if (!Number.isFinite(entry?.customer_voucher_id)) return;
    const rowVersion = resolveRowVersion(entry);
    if (!rowVersion) return;
    latestRowVersionMap.set(Number(entry.customer_voucher_id), rowVersion);
  });

  return entries.map((entry) => {
    const nextRowVersion = latestRowVersionMap.get(entry.customer_voucher_id);
    return nextRowVersion ? { ...entry, row_version: nextRowVersion } : entry;
  });
};

interface ICardItem {
  id: number;
  name: string;
  type: CardType;
  code: string;
  price: number;
  balance?: number;
  onSelect?: (cardId: number) => void;
  onUse?: (cardId: number) => void;
  onInfo?: (cardId: number) => void;
  isAssigned?: boolean;
  disableUse?: boolean;
}
export default function CashierPage() {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const urlSearchParams = useSearchParams();
  const { selectedBranchId } = useBranch();
  const { user } = useAuth();
  const [pendingOrderDiscount, setPendingOrderDiscount] =
    useState<PendingOrderDiscount | null>(null);
  const [showServiceCardModal, setShowServiceCardModal] = useState(false);
  const [moneyCardDialog, setMoneyCardDialog] =
    useState<MoneyCardDialogState | null>(null);
  const [serviceCardModalSignal, setServiceCardModalSignal] = useState(0);
  const [serviceCardModalPreset, setServiceCardModalPreset] = useState<{
    customerVoucherId?: number | null;
    step?: "select" | "assign";
  } | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showPurchasedCardsModal, setShowPurchasedCardsModal] = useState(false);
  const [showPromotionModal, setShowPromotionModal] = useState(false);
  const [showDiscountModal, setShowDiscountModal] = useState(false);

  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(
    null,
  );

  const [isPaymentSectionExpanded, setIsPaymentSectionExpanded] =
    useState(false);
  const [showCustomerFormModal, setShowCustomerFormModal] = useState(false);

  const [activeTab, setActiveTab] = useState<"services" | "products" | "cards">(
    "services",
  );
  const [cardSearchTerm, setCardSearchTerm] = useState("");
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);

  const [isEditCustomerInfoModalOpen, setIsEditCustomerInfoModalOpen] =
    useState(false);

  // Clear pending order discount when closing payment modal
  useEffect(() => {
    if (!showPaymentModal) {
      setPendingOrderDiscount(null);
    }
  }, [showPaymentModal]);
  const [isCustomerInfoModalOpen, setIsCustomerInfoModalOpen] = useState(false);
  const [cancelOrderModal, setCancelOrderModal] = useState(false);
  const [selectedServiceCards, setSelectedServiceCards] = useState<any[]>([]);
  const [showVoucherModal, setShowVoucherModal] = useState(false);
  const [editItem, setEditItem] = useState<OrderItem | null>(null);
  const [pendingAddItem, setPendingAddItem] = useState<PendingAddItem | null>(
    null,
  );
  const [pendingVoucherUsage, setPendingVoucherUsage] = useState<{
    card: IUsedVoucher;
    item: OrderItem;
  } | null>(null);
  const [customerModalMode, setCustomerModalMode] = useState<
    "info" | "create"
  >("info");
  const [isWalkInCustomer, setIsWalkInCustomer] = useState(false);
  const [walkInGender, setWalkInGender] = useState<Gender>(Gender.Other);
  const [walkInCustomerId, setWalkInCustomerId] = useState<number | null>(null);
  const [searchParams, setSearchParams] = useState<CustomerSearchParams>({
    page_size: 20,
  });
  const [purchasedCardsSnapshot, setPurchasedCardsSnapshot] = useState<any[]>(
    [],
  );
  const [showCustomerSearchDropdown, setShowCustomerSearchDropdown] =
    useState(false);
  const customerSearchRef = useRef<HTMLDivElement>(null);
  const userBranchIds = useMemo(
    () =>
      (user?.branchIds || [])
        .map((id) => Number(id))
        .filter((id) => Number.isFinite(id)),
    [user?.branchIds],
  );
  const isCashierRole = user?.role === "Cashier";
  const requiresBranchSelection = isCashierRole && userBranchIds.length > 1;
  const hasBranchSelected = Boolean(selectedBranchId);
  const canUseBranch = !requiresBranchSelection || hasBranchSelected;
  const isBranchAllowed =
    !isCashierRole ||
    !userBranchIds.length ||
    (selectedBranchId ? userBranchIds.includes(selectedBranchId) : false);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        customerSearchRef.current &&
        !customerSearchRef.current.contains(event.target as Node)
      ) {
        setShowCustomerSearchDropdown(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    setSearchParams((prev) => ({
      ...prev,
      branch_ids:
        canUseBranch && selectedBranchId ? [selectedBranchId] : undefined,
      page_size: prev.page_size ?? 20,
    }));
  }, [canUseBranch, selectedBranchId]);

  const {
    state,
    customerPatch,
    setBranch,
    orderPatch,
    itemAdd,
    itemUpdateById,
    itemRemoveById,
    itemsSet,
    addVoucher,
    voucherInforPatch,
    reset,
    hydrate,
  } = useOrderForm();
  const lastHandledBlockedOrderRef = useRef<string>("");
  const isResettingAfterPaymentRef = useRef(false);
  const resetAfterPaymentTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const lockedCashierOrderHandlerRef = useRef<
    (
      status?: number | null,
      rawMessage?: string | null,
      options?: { notify?: boolean; orderId?: number | null },
    ) => void
  >(() => { });

  useEffect(() => {
    if (!selectedBranchId) return;
    if (state.branch_id === selectedBranchId) return;
    setBranch(selectedBranchId);
  }, [selectedBranchId, setBranch, state.branch_id]);

  const extractOrderSummary = useCallback(
    (response: any) => {
      const summary = response?.items?.summary ?? response?.items?.data?.summary;
      const detail = response?.items?.data ?? response?.items;
      if (!summary && !detail) return null;

      return {
        subtotal: summary?.subtotal ?? detail?.subtotal ?? 0,
        line_discount_total:
          summary?.line_discount_total ?? detail?.line_discount_total ?? 0,
        order_discount_total:
          summary?.order_discount_total ?? detail?.order_discount_total ?? 0,
        coupon_discount_total:
          summary?.coupon_discount_total ?? detail?.coupon_discount_total ?? 0,
        tax_total: summary?.tax_total ?? detail?.tax_total ?? 0,
        fee_total: summary?.fee_total ?? detail?.fee_total ?? 0,
        grand_total: summary?.grand_total ?? detail?.grand_total ?? 0,
        paid_total: summary?.paid_total ?? detail?.paid_total ?? 0,
      };
    },
    [],
  );
  const ensureApiSuccess = useCallback((response: any, fallbackMessage: string) => {
    if (response?.is_success === false) {
      const message =
        response?.error_message ||
        response?.items?.message ||
        fallbackMessage;
      if (isCashierBlockedOrderMessage(message)) {
        lockedCashierOrderHandlerRef.current(undefined, message);
        return false;
      }
      toast.error(message);
      return false;
    }
    return true;
  }, []);

  const tempTotalAfterLineDiscount = useMemo(
    () =>
      Math.max(
        0,
        (state.order.subtotal || 0) - (state.order.line_discount_total || 0),
      ),
    [state.order.line_discount_total, state.order.subtotal],
  );
  const previewOrderDiscountTotal =
    (pendingOrderDiscount?.amount ?? state.order.order_discount_total) || 0;
  const previewCouponDiscountTotal = state.order.coupon_discount_total || 0;
  const previewTaxTotal = state.order.tax_total || 0;
  const previewFeeTotal = state.order.fee_total || 0;
  const previewGrandTotal = useMemo(
    () =>
      Math.max(
        0,
        tempTotalAfterLineDiscount -
          previewOrderDiscountTotal -
          previewCouponDiscountTotal +
          previewTaxTotal +
          previewFeeTotal,
      ),
    [
      previewCouponDiscountTotal,
      previewFeeTotal,
      previewOrderDiscountTotal,
      previewTaxTotal,
      tempTotalAfterLineDiscount,
    ],
  );

  const applyOrderSummary = useCallback((summary: any) => {
    if (!summary) return;
    orderPatch({
      subtotal: summary.subtotal,
      line_discount_total: summary.line_discount_total,
      order_discount_total: summary.order_discount_total,
      coupon_discount_total: summary.coupon_discount_total,
      tax_total: summary.tax_total,
      fee_total: summary.fee_total,
      grand_total: summary.grand_total,
      paid_total: summary.paid_total,
    });
  }, [orderPatch]);

  const applyVoucherInforFromResponse = useCallback((
    response: any,
    localVoucherInfor?: Partial<typeof state.voucher_infor>,
  ) => {
    const voucherInfor =
      response?.items?.data?.voucher_infor ?? response?.items?.voucher_infor;
    if (!voucherInfor) {
      if (!localVoucherInfor) return;
      voucherInforPatch({
        money: localVoucherInfor.money ?? state.voucher_infor.money,
        times: localVoucherInfor.times ?? state.voucher_infor.times,
        combo: localVoucherInfor.combo ?? state.voucher_infor.combo,
      });
      return;
    }

    const localMoney = localVoucherInfor?.money ?? state.voucher_infor.money;
    const localTimes = localVoucherInfor?.times ?? state.voucher_infor.times;
    const localCombo = localVoucherInfor?.combo ?? state.voucher_infor.combo;

    voucherInforPatch({
      money: voucherInfor.money ?? localMoney ?? [],
      times: mergeUsageEntriesWithLocalMetadata(
        voucherInfor.times ?? [],
        localTimes ?? [],
      ),
      combo: mergeUsageEntriesWithLocalMetadata(
        voucherInfor.combo ?? [],
        localCombo ?? [],
      ),
    });
  }, [
    state.voucher_infor.combo,
    state.voucher_infor.money,
    state.voucher_infor.times,
    voucherInforPatch,
  ]);
  const syncLatestOrderRowVersion = useCallback(
    async (orderId: number, response?: any) => {
      const responseRowVersion = extractOrderRowVersionFromResponse(response);
      if (responseRowVersion) {
        if (responseRowVersion !== state.order.row_version) {
          orderPatch({ row_version: responseRowVersion });
        }
        return responseRowVersion;
      }

      const detailResponse = await queryClient.fetchQuery({
        queryKey: ["order-detail", orderId],
        queryFn: () => getDetail(orderId),
        staleTime: 0,
      });
      const detailRowVersion = resolveRowVersion(detailResponse?.items);
      if (detailRowVersion) {
        if (detailRowVersion !== state.order.row_version) {
          orderPatch({ row_version: detailRowVersion });
        }
        return detailRowVersion;
      }

      return undefined;
    },
    [orderPatch, queryClient, state.order.row_version],
  );
  const buildStateWithLatestConcurrency = useCallback(
    async (
      orderId: number,
      baseState: ReturnType<typeof useOrderForm>["state"],
    ) => {
      const detailResponse = await queryClient.fetchQuery({
        queryKey: ["order-detail", orderId],
        queryFn: () => getDetail(orderId),
        staleTime: 0,
      });
      const detail = detailResponse?.items;
      if (!detail) return null;
      if (!isCashierEditableOrderStatus(detail.status)) {
        lockedCashierOrderHandlerRef.current(detail.status);
        return null;
      }

      const latestVoucherInfor =
        (detail as any)?.voucher_infor ??
        (detail as any)?.items?.voucher_infor ??
        (detail as any)?.data?.voucher_infor ??
        {};

      return {
        ...baseState,
        order: {
          ...baseState.order,
          row_version: resolveRowVersion(detail) ?? baseState.order.row_version,
        },
        voucher_infor: {
          money: syncVoucherEntryRowVersions(
            baseState.voucher_infor.money,
            latestVoucherInfor.money ?? [],
          ),
          times: syncVoucherEntryRowVersions(
            baseState.voucher_infor.times,
            latestVoucherInfor.times ?? [],
          ),
          combo: syncVoucherEntryRowVersions(
            baseState.voucher_infor.combo,
            latestVoucherInfor.combo ?? [],
          ),
        },
      };
    },
    [queryClient],
  );
  const handleVoucherMutationSuccess = useCallback(
    async (
      orderId: number,
      response: any,
      localVoucherInfor?: Partial<typeof state.voucher_infor>,
    ) => {
      applyOrderSummary(extractOrderSummary(response));
      applyVoucherInforFromResponse(response, localVoucherInfor);
      await syncLatestOrderRowVersion(orderId, response);
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["order-detail", orderId],
        }),
        queryClient.invalidateQueries({
          queryKey: ["customer-vouchers"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["used-vouchers"],
        }),
      ]);
    },
    [
      applyOrderSummary,
      applyVoucherInforFromResponse,
      extractOrderSummary,
      queryClient,
      syncLatestOrderRowVersion,
    ],
  );

  const normalizeLineDiscount = (
    discountAmount?: number | null,
    discountPercent?: number | null,
  ) => {
    const normalizedAmount = Number.isFinite(discountAmount)
      ? Math.max(0, Number(discountAmount))
      : undefined;
    const normalizedPercent = Number.isFinite(discountPercent)
      ? Math.min(100, Math.max(0, Number(discountPercent)))
      : undefined;

    if (typeof normalizedAmount === "number" && normalizedAmount > 0) {
      return {
        discountAmount: normalizedAmount,
        discountPercent: undefined,
        payloadDiscountAmount: normalizedAmount,
        payloadDiscountPercent: 0,
      };
    }

    if (typeof normalizedPercent === "number" && normalizedPercent > 0) {
      return {
        discountAmount: undefined,
        discountPercent: normalizedPercent,
        payloadDiscountAmount: 0,
        payloadDiscountPercent: normalizedPercent,
      };
    }

    return {
      discountAmount: undefined,
      discountPercent: undefined,
      payloadDiscountAmount: 0,
      payloadDiscountPercent: 0,
    };
  };

  const normalizeEmployeeSelection = (input: {
    serviceEmployeeIds?: number[];
    serviceEmployeeId?: number;
    serviceEmployeeNames?: string[];
    serviceEmployeeName?: string;
  }) => {
    const serviceEmployeeIds = Array.isArray(input.serviceEmployeeIds)
      ? input.serviceEmployeeIds.filter(
        (id): id is number => typeof id === "number",
      )
      : [];
    const serviceEmployeeNames = Array.isArray(input.serviceEmployeeNames)
      ? input.serviceEmployeeNames.filter(
        (name): name is string =>
          typeof name === "string" && Boolean(name.trim()),
      )
      : [];
    const fallbackEmployeeId =
      typeof input.serviceEmployeeId === "number"
        ? input.serviceEmployeeId
        : undefined;
    const fallbackEmployeeName =
      typeof input.serviceEmployeeName === "string" &&
        input.serviceEmployeeName.trim()
        ? input.serviceEmployeeName
        : undefined;
    const normalizedServiceEmployeeIds = serviceEmployeeIds.length
      ? serviceEmployeeIds
      : typeof fallbackEmployeeId === "number"
        ? [fallbackEmployeeId]
        : [];
    const normalizedServiceEmployeeNames = serviceEmployeeNames.length
      ? serviceEmployeeNames
      : fallbackEmployeeName
        ? [fallbackEmployeeName]
        : [];

    return {
      serviceEmployeeId: normalizedServiceEmployeeIds[0],
      serviceEmployeeIds: normalizedServiceEmployeeIds.length
        ? normalizedServiceEmployeeIds
        : undefined,
      serviceEmployeeName: normalizedServiceEmployeeNames[0],
      serviceEmployeeNames: normalizedServiceEmployeeNames.length
        ? normalizedServiceEmployeeNames
        : undefined,
    };
  };

  const normalizeComboUsageItems = (
    comboUsageItems?: OrderItemEditValues["comboUsageItems"],
  ) =>
    comboUsageItems
      ?.filter(
        (combo) =>
          Number.isFinite(combo.serviceId) && Number.isFinite(combo.quantity),
      )
      ?.map((combo) => ({
        serviceId: combo.serviceId,
        quantity: Math.max(0, Math.floor(combo.quantity)),
        name: combo.name,
        ...normalizeEmployeeSelection({
          serviceEmployeeId: combo.serviceEmployeeId,
          serviceEmployeeIds: combo.serviceEmployeeIds,
          serviceEmployeeName: combo.serviceEmployeeName,
          serviceEmployeeNames: combo.serviceEmployeeNames,
        }),
      })) ?? [];

  const buildComboUsageItemsPayload = (
    comboUsageItems: ReturnType<typeof normalizeComboUsageItems>,
  ) =>
    comboUsageItems
      .filter((combo) => combo.quantity > 0)
      .map((combo) => ({
        service_id: combo.serviceId,
        qty: combo.quantity,
        service_name: combo.name || `Dịch vụ #${combo.serviceId}`,
        ...(typeof combo.serviceEmployeeId === "number"
          ? { service_employee_id: combo.serviceEmployeeId }
          : {}),
        ...(combo.serviceEmployeeIds?.length
          ? { service_employee_ids: combo.serviceEmployeeIds }
          : {}),
        ...(combo.serviceEmployeeName
          ? { service_employee_name: combo.serviceEmployeeName }
          : {}),
        ...(combo.serviceEmployeeNames?.length
          ? { service_employee_names: combo.serviceEmployeeNames }
          : {}),
      }));

  const buildNormalizedComboUsageSignature = (
    comboUsageItems: Array<{
      service_id?: number;
      qty: number;
      service_employee_id?: number;
      service_employee_ids?: number[];
    }>,
  ) =>
    comboUsageItems
      .filter((item) => Number.isFinite(item.service_id) && item.qty > 0)
      .map((item) => ({
        service_id: item.service_id as number,
        qty: item.qty,
        service_employee_ids:
          normalizeEmployeeSelection({
            serviceEmployeeId: item.service_employee_id,
            serviceEmployeeIds: item.service_employee_ids,
          }).serviceEmployeeIds ?? [],
      }))
      .sort((left, right) => left.service_id - right.service_id);

  const buildOrderItemPayload = (item: OrderItem, quantity?: number) => {
    const isVoucherUsage =
      item.type === OrderItemType.Voucher && item.price === 0;
    const refId = isVoucherUsage ? (item.sourceVoucherId ?? item.id) : item.id;
    const normalizedDiscount = normalizeLineDiscount(
      item.discountAmount,
      item.discountPercent,
    );
    const serviceEmployeeIds =
      item.serviceEmployeeIds && item.serviceEmployeeIds.length
        ? item.serviceEmployeeIds
        : typeof item.serviceEmployeeId === "number"
          ? [item.serviceEmployeeId]
          : [];
    return {
      client_request_id: createClientRequestId(),
      type: item.type,
      ref_id: refId,
      name: item.name,
      unit_price: item.price,
      quantity: typeof quantity === "number" ? quantity : item.quantity,
      discount_amount: normalizedDiscount.payloadDiscountAmount,
      discount_percent: normalizedDiscount.payloadDiscountPercent,
      ...(item.code ? { code: item.code } : {}),
      ...(serviceEmployeeIds.length
        ? { service_employee_ids: serviceEmployeeIds }
        : {}),
      ...(item.consultantId
        ? { consultant_employee_id: item.consultantId }
        : {}),
      ...(item.salesId ? { sales_employee_id: item.salesId } : {}),
      ...(item.referralId ? { referrer_employee_id: item.referralId } : {}),
    };
  };

  const openAddQuantityModal = (pending: PendingAddItem) => {
    if (catalogModalTimerRef.current) {
      clearTimeout(catalogModalTimerRef.current);
      catalogModalTimerRef.current = null;
    }

    // Do not keep the catalog sheet and the edit dialog open together.
    // The overlapping Radix focus traps can leave footer actions unclickable.
    if (isCatalogOpen) {
      setIsCatalogOpen(false);
      catalogModalTimerRef.current = setTimeout(() => {
        setPendingAddItem(pending);
        catalogModalTimerRef.current = null;
      }, 320);
      return;
    }

    setPendingAddItem(pending);
  };

  const closeAddQuantityModal = () => {
    if (catalogModalTimerRef.current) {
      clearTimeout(catalogModalTimerRef.current);
      catalogModalTimerRef.current = null;
    }
    setPendingAddItem(null);
  };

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
            !item.isAssignedVoucher,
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
        price: pendingAddItem.item.price,
        quantity: 1,
        type: OrderItemType.Voucher,
        code: pendingAddItem.item.code,
      };
    }
    return null;
  }, [pendingAddItem, pendingExistingItem]);

  const openEditItemModal = (item: OrderItem) => {
    setEditItem(item);
  };

  const closeEditItemModal = () => {
    setEditItem(null);
  };

  const closeTransientCashierOverlays = () => {
    closeEditItemModal();
    setPendingAddItem(null);
    setPendingVoucherUsage(null);
  };

  const handleRemoveEditItem = async () => {
    if (!editItem) return;
    if (editItem.type === OrderItemType.Voucher && editItem.price === 0) {
      const nextTimes = state.voucher_infor.times.map((entry) => ({ ...entry }));
      const nextCombo = state.voucher_infor.combo.map((entry) => ({ ...entry }));
      const removeUsageItems = (
        entries: typeof nextTimes,
        isCombo: boolean,
      ) => {
        let updated = false;
        const nextEntries = entries
          .map((entry) => {
            if (entry.customer_voucher_id !== editItem.sourceVoucherId) return entry;
            const existingItems = entry.usage_items || [];
            if (existingItems.length === 0) {
              updated = true;
              return null;
            }
            const usageItems = existingItems
              .map((item) => ({ ...item }))
              .filter((item) => {
                const matchesService = isCombo
                  ? item.service_id === editItem.sourceServiceId
                  : Number.isFinite(editItem.sourceServiceId)
                    ? item.service_id === editItem.sourceServiceId
                    : !Number.isFinite(item.service_id);
                if (!matchesService) return true;
                updated = true;
                return false;
              });
            return usageItems.length ? { ...entry, usage_items: usageItems } : null;
          })
          .filter(Boolean) as typeof entries;
        return { updated, nextEntries };
      };

      const timesResult = removeUsageItems(nextTimes, false);
      const comboResult = removeUsageItems(nextCombo, true);
      if (timesResult.updated || comboResult.updated) {
        const orderId = await ensureOrderDraft();
        if (orderId) {
          try {
            const didApply = await applyVoucherSnapshot(
              orderId,
              {
                times: timesResult.nextEntries,
                combo: comboResult.nextEntries,
              },
              {
                times: timesResult.nextEntries,
                combo: comboResult.nextEntries,
              },
              "Xóa thẻ sử dụng thất bại.",
            );
            if (!didApply) {
              closeEditItemModal();
              return;
            }
            itemRemoveById(editItem.orderDetailId ?? editItem.id);
          } catch (error: any) {
            handleCashierMutationError(error, "Xóa thẻ sử dụng thất bại.");
          }
        }
      }
      closeEditItemModal();
      return;
    }
    const orderId = await ensureOrderDraft();
    if (orderId && editItem.orderDetailId) {
      const localItemId = editItem.orderDetailId ?? editItem.id;
      try {
        const response = await deleteOrderItem({
          id: orderId,
          itemId: editItem.orderDetailId,
        });
        if (!ensureApiSuccess(response, "Xóa sản phẩm thất bại.")) {
          return;
        }
        applyOrderSummary(extractOrderSummary(response));
        itemRemoveById(localItemId);
        await syncLatestOrderRowVersion(orderId, response);
      } catch (error: any) {
        handleCashierMutationError(error, "Xóa sản phẩm thất bại.");
        return;
      }
      closeEditItemModal();
      return;
    }
    itemRemoveById(editItem.orderDetailId ?? editItem.id);
    closeEditItemModal();
  };

  const confirmEditItemUpdate = async (values: OrderItemEditValues) => {
    if (!editItem) return;
    const rawValue = Number(values.quantity);
    if (Number.isNaN(rawValue)) return;
    const normalized = Math.max(0, Math.floor(rawValue));
    const isComboVoucherUsage =
      editItem.type === OrderItemType.Voucher &&
      editItem.price === 0 &&
      editItem.voucherType === CardType.Combo;
    const normalizedComboItems = normalizeComboUsageItems(values.comboUsageItems);
    const comboQuantityMap = new Map(
      normalizedComboItems.map((combo) => [combo.serviceId, combo.quantity]),
    );
    const normalizedDiscount = normalizeLineDiscount(
      values.discountAmount,
      values.discountPercent,
    );
    const nextPrice =
      editItem.type === OrderItemType.Product ||
        editItem.type === OrderItemType.ServiceSession
        ? Number.isFinite(values.price)
          ? Math.max(0, Number(values.price))
          : editItem.price
        : editItem.price;
    const comboTotalQuantity = normalizedComboItems.reduce(
      (sum, item) => sum + item.quantity,
      0,
    );

    const maxQuantity = editItem.isAssignedVoucher
      ? editItem.quantity
      : undefined;
    const nextQuantity =
      typeof maxQuantity === "number"
        ? Math.min(normalized, maxQuantity)
        : normalized;
    const quantityForCurrentItem =
      isComboVoucherUsage && Number.isFinite(editItem.sourceServiceId)
        ? comboQuantityMap.get(editItem.sourceServiceId as number) ??
        nextQuantity
        : nextQuantity;

    const normalizedTotal = isComboVoucherUsage ? comboTotalQuantity : nextQuantity;

    if (normalizedTotal <= 0) {
      await handleRemoveEditItem();
      return;
    }

    const nextServiceEmployeeIds = values.serviceEmployeeIds?.length
      ? values.serviceEmployeeIds
      : undefined;
    const nextServiceEmployeeId = nextServiceEmployeeIds
      ? undefined
      : values.serviceEmployeeId;
    const patch: Partial<OrderItem> = {
      quantity: quantityForCurrentItem,
      price: nextPrice,
      ...(isComboVoucherUsage
        ? {}
        : {
          serviceEmployeeIds: nextServiceEmployeeIds,
          serviceEmployeeId: nextServiceEmployeeId,
          serviceEmployeeNames: values.serviceEmployeeNames,
          serviceEmployeeName: values.serviceEmployeeName,
        }),
      consultantId: values.consultantId,
      consultantName: values.consultantName,
      salesId: values.salesId,
      salesName: values.salesName,
      referralId: values.referralId,
      referralName: values.referralName,
      discountAmount: normalizedDiscount.discountAmount,
      discountPercent: normalizedDiscount.discountPercent,
    };

    const comboUsageChanged = (() => {
      if (!isComboVoucherUsage) return false;
      const currentEntry = state.voucher_infor.combo.find(
        (entry) => entry.customer_voucher_id === editItem.sourceVoucherId,
      );
      const nextUsageItems = buildComboUsageItemsPayload(normalizedComboItems);
      if (!currentEntry) return nextUsageItems.length > 0;
      const currentSignature = JSON.stringify(
        buildNormalizedComboUsageSignature(
          (currentEntry.usage_items || []) as Array<{
            service_id?: number;
            qty: number;
            service_employee_id?: number;
            service_employee_ids?: number[];
          }>,
        ),
      );
      const nextSignature = JSON.stringify(
        buildNormalizedComboUsageSignature(nextUsageItems),
      );
      return currentSignature !== nextSignature;
    })();

    const serviceEmployeeChanged = isComboVoucherUsage
      ? false
      : (editItem.serviceEmployeeIds || []).join(",") !==
      (nextServiceEmployeeIds || []).join(",") ||
      editItem.serviceEmployeeId !== nextServiceEmployeeId ||
      (editItem.serviceEmployeeNames || []).join(",") !==
      (values.serviceEmployeeNames || []).join(",") ||
      editItem.serviceEmployeeName !== values.serviceEmployeeName;

    const hasChanges =
      nextQuantity !== editItem.quantity ||
      nextPrice !== editItem.price ||
      serviceEmployeeChanged ||
      editItem.consultantId !== values.consultantId ||
      editItem.consultantName !== values.consultantName ||
      editItem.salesId !== values.salesId ||
      editItem.salesName !== values.salesName ||
      editItem.referralId !== values.referralId ||
      editItem.referralName !== values.referralName ||
      editItem.discountAmount !== normalizedDiscount.discountAmount ||
      editItem.discountPercent !== normalizedDiscount.discountPercent ||
      comboUsageChanged;

    if (!hasChanges) {
      closeEditItemModal();
      return;
    }

    if (editItem.type === OrderItemType.Voucher && editItem.price === 0) {
      const nextTimes = state.voucher_infor.times.map((entry) => ({ ...entry }));
      const nextCombo = state.voucher_infor.combo.map((entry) => ({ ...entry }));
      if (isComboVoucherUsage) {
        const comboResult = (() => {
          const nextUsageItems = buildComboUsageItemsPayload(normalizedComboItems);
          const entryIndex = nextCombo.findIndex(
            (entry) => entry.customer_voucher_id === editItem.sourceVoucherId,
          );
          const currentEntry = entryIndex >= 0 ? nextCombo[entryIndex] : undefined;
          const currentSignature = JSON.stringify(
            buildNormalizedComboUsageSignature(
              (currentEntry?.usage_items || []) as Array<{
                service_id?: number;
                qty: number;
                service_employee_id?: number;
                service_employee_ids?: number[];
              }>,
            ),
          );
          const nextSignature = JSON.stringify(
            buildNormalizedComboUsageSignature(nextUsageItems),
          );
          const updated = currentSignature !== nextSignature;
          const nextEntries = nextCombo.slice();
          if (!updated) {
            return { updated, nextEntries };
          }
          if (entryIndex >= 0) {
            if (nextUsageItems.length > 0) {
              nextEntries[entryIndex] = {
                ...nextEntries[entryIndex],
                usage_items: nextUsageItems,
              };
            } else {
              nextEntries.splice(entryIndex, 1);
            }
          } else if (
            nextUsageItems.length > 0 &&
            Number.isFinite(editItem.sourceVoucherId)
          ) {
            nextEntries.push({
              customer_voucher_id: editItem.sourceVoucherId as number,
              usage_items: nextUsageItems,
            });
          }
          return { updated, nextEntries };
        })();

        if (comboResult.updated) {
          const orderId = await ensureOrderDraft();
          if (orderId) {
            try {
              const didApply = await applyVoucherSnapshot(
                orderId,
                { combo: comboResult.nextEntries },
                { combo: comboResult.nextEntries },
                "Cập nhật thẻ sử dụng thất bại.",
              );
              if (!didApply) {
                closeEditItemModal();
                return;
              }
            } catch (error: any) {
              handleCashierMutationError(error, "Cập nhật thẻ sử dụng thất bại.");
              return;
            }
          }
        }
        closeEditItemModal();
        return;
      }
      const updateUsageItems = (
        entries: typeof nextTimes,
        isCombo: boolean,
      ) => {
        let updated = false;
        const nextEntries = entries
          .map((entry) => {
            if (entry.customer_voucher_id !== editItem.sourceVoucherId) return entry;
            let matched = false;
            const usageItems = (entry.usage_items || [])
              .map((item) => ({ ...item }))
              .filter((item) => {
                const matchesService = isCombo
                  ? item.service_id === editItem.sourceServiceId
                  : Number.isFinite(editItem.sourceServiceId)
                    ? item.service_id === editItem.sourceServiceId
                    : !Number.isFinite(item.service_id);
                if (!matchesService) return true;
                matched = true;
                if (nextQuantity <= 0) return false;
                item.qty = nextQuantity;
                if (typeof nextServiceEmployeeId === "number") {
                  item.service_employee_id = nextServiceEmployeeId;
                } else {
                  delete (item as any).service_employee_id;
                }
                if (nextServiceEmployeeIds?.length) {
                  item.service_employee_ids = nextServiceEmployeeIds;
                } else {
                  delete (item as any).service_employee_ids;
                }
                if (values.serviceEmployeeName) {
                  (item as any).service_employee_name = values.serviceEmployeeName;
                } else {
                  delete (item as any).service_employee_name;
                }
                if (values.serviceEmployeeNames?.length) {
                  (item as any).service_employee_names = values.serviceEmployeeNames;
                } else {
                  delete (item as any).service_employee_names;
                }
                updated = true;
                return true;
              });
            if (!matched && nextQuantity > 0) {
              if (isCombo && !Number.isFinite(editItem.sourceServiceId)) {
                return entry;
              }
              const baseItem: VoucherUsageItem = {
                qty: nextQuantity,
                service_name: editItem.name,
                ...(Number.isFinite(editItem.sourceServiceId)
                  ? { service_id: editItem.sourceServiceId }
                  : {}),
                ...(typeof nextServiceEmployeeId === "number"
                  ? { service_employee_id: nextServiceEmployeeId }
                  : {}),
                ...(nextServiceEmployeeIds?.length
                  ? { service_employee_ids: nextServiceEmployeeIds }
                  : {}),
                ...(values.serviceEmployeeName
                  ? { service_employee_name: values.serviceEmployeeName }
                  : {}),
                ...(values.serviceEmployeeNames?.length
                  ? { service_employee_names: values.serviceEmployeeNames }
                  : {}),
              };
              usageItems.push(baseItem);
              updated = true;
            }
            if (!updated) return entry;
            return usageItems.length ? { ...entry, usage_items: usageItems } : null;
          })
          .filter(Boolean) as typeof entries;
        return { updated, nextEntries };
      };

      const timesResult = updateUsageItems(nextTimes, false);
      const comboResult = updateUsageItems(nextCombo, true);
      if (timesResult.updated || comboResult.updated) {
        const orderId = await ensureOrderDraft();
        if (orderId) {
          try {
            const didApply = await applyVoucherSnapshot(
              orderId,
              {
                times: timesResult.nextEntries,
                combo: comboResult.nextEntries,
              },
              {
                times: timesResult.nextEntries,
                combo: comboResult.nextEntries,
              },
              "Cập nhật thẻ sử dụng thất bại.",
            );
            if (!didApply) {
              closeEditItemModal();
              return;
            }
          } catch (error: any) {
            handleCashierMutationError(error, "Cập nhật thẻ sử dụng thất bại.");
          }
        }
      }
      closeEditItemModal();
      return;
    }

    const activeOrderId = await ensureOrderDraft();
    if (activeOrderId && editItem.orderDetailId) {
      try {
        const response = await updateOrderItem({
          id: activeOrderId,
          itemId: editItem.orderDetailId,
          data: buildOrderItemPayload({ ...editItem, ...patch }),
        });
        if (!ensureApiSuccess(response, "Cập nhật sản phẩm thất bại.")) {
          return;
        }
        applyOrderSummary(extractOrderSummary(response));
        itemUpdateById(editItem.orderDetailId ?? editItem.id, patch);
      } catch (error: any) {
        handleCashierMutationError(error, "Cập nhật sản phẩm thất bại.");
        return;
      }
      closeEditItemModal();
      return;
    }

    itemUpdateById(editItem.orderDetailId ?? editItem.id, patch);
    closeEditItemModal();
  };

  const addNewItemToOrder = async (newItem: OrderItem) => {
    const orderId = await ensureOrderDraft();
    if (!orderId) return false;
    try {
      const response: any = await addOrderItem({
        id: orderId,
        data: buildOrderItemPayload(newItem),
      });
      if (response?.is_success === false) {
        toast.error(
          response?.error_message ||
          "Thêm sản phẩm thất bại. Vui lòng thử lại.",
        );
        return false;
      }
      const itemId =
        response?.items?.data?.items?.[0]?.id ??
        response?.items?.items?.[0]?.id ??
        response?.items?.data?.items?.[0]?.order_detail_id;
      applyOrderSummary(extractOrderSummary(response));
      itemAdd({ ...newItem, orderDetailId: itemId });
      return true;
    } catch (error: any) {
      handleCashierMutationError(error, "Thêm sản phẩm thất bại. Vui lòng thử lại.");
      return false;
    }
  };

  const updateExistingItemFields = async (
    item: OrderItem,
    patch: Partial<OrderItem>,
  ) => {
    const nextItem = { ...item, ...patch };
    const activeOrderId = await ensureOrderDraft();
    if (activeOrderId && item.orderDetailId) {
      try {
        const response = await updateOrderItem({
          id: activeOrderId,
          itemId: item.orderDetailId,
          data: buildOrderItemPayload(nextItem),
        });
        if (!ensureApiSuccess(response, "Cập nhật sản phẩm thất bại.")) {
          return;
        }
        applyOrderSummary(extractOrderSummary(response));
        itemUpdateById(item.orderDetailId ?? item.id, patch);
      } catch (error: any) {
        handleCashierMutationError(error, "Cập nhật sản phẩm thất bại.");
        return;
      }
      return;
    }
    itemUpdateById(item.orderDetailId ?? item.id, patch);
  };

  const confirmAddQuantity = async (values: OrderItemEditValues) => {
    if (!pendingAddItem || !pendingModalItem) return;
    const rawValue = Number(values.quantity);
    if (!Number.isFinite(rawValue)) return;
    const quantity = Math.max(1, Math.floor(rawValue));
    const nextPrice =
      pendingModalItem.type === OrderItemType.Product ||
        pendingModalItem.type === OrderItemType.ServiceSession
        ? Number.isFinite(values.price)
          ? Math.max(0, Number(values.price))
          : pendingModalItem.price
        : pendingModalItem.price;
    const normalizedDiscount = normalizeLineDiscount(
      values.discountAmount,
      values.discountPercent,
    );

    const nextServiceEmployeeIds = values.serviceEmployeeIds?.length
      ? values.serviceEmployeeIds
      : undefined;
    const nextServiceEmployeeId = nextServiceEmployeeIds
      ? undefined
      : values.serviceEmployeeId;
    const patch: Partial<OrderItem> = {
      quantity,
      price: nextPrice,
      serviceEmployeeIds: nextServiceEmployeeIds,
      serviceEmployeeId: nextServiceEmployeeId,
      serviceEmployeeNames: values.serviceEmployeeNames,
      serviceEmployeeName: values.serviceEmployeeName,
      consultantId: values.consultantId,
      consultantName: values.consultantName,
      salesId: values.salesId,
      salesName: values.salesName,
      referralId: values.referralId,
      referralName: values.referralName,
      discountAmount: normalizedDiscount.discountAmount,
      discountPercent: normalizedDiscount.discountPercent,
    };

    if (pendingExistingItem) {
      await updateExistingItemFields(pendingExistingItem, patch);
      closeAddQuantityModal();
      return;
    }

    const newItem: OrderItem = {
      ...pendingModalItem,
      ...patch,
      quantity,
      price: nextPrice,
    };
    const didAdd = await addNewItemToOrder(newItem);
    if (didAdd) {
      closeAddQuantityModal();
    }
  };

  const confirmAddVoucherUsage = async (values: OrderItemEditValues) => {
    if (!pendingVoucherUsage) return;
    const { card, item } = pendingVoucherUsage;
    const isComboVoucherUsage = item.voucherType === CardType.Combo;
    const rawValue = Number(values.quantity);
    if (!Number.isFinite(rawValue)) return;
    const quantity = Math.max(0, Math.floor(rawValue));
    const normalizedComboItems = normalizeComboUsageItems(values.comboUsageItems);
    const comboTotalQuantity = normalizedComboItems.reduce(
      (sum, combo) => sum + combo.quantity,
      0,
    );
    const serviceEmployeeIds = values.serviceEmployeeIds?.length
      ? values.serviceEmployeeIds
      : undefined;
    const serviceEmployeeId = serviceEmployeeIds
      ? undefined
      : values.serviceEmployeeId;
    const baseEntry = {
      customer_voucher_id: card.id,
      ...(resolveRowVersion(card) ? { row_version: resolveRowVersion(card) } : {}),
      voucher_id: card.voucher_id,
      voucher_name: card.voucher_name,
      voucher_code: card.code ?? undefined,
    };

    if (isComboVoucherUsage) {
      const nextCombo = state.voucher_infor.combo.map((entry) => ({
        ...entry,
        usage_items: (entry.usage_items || []).map((usage) => ({ ...usage })),
      }));
      const entryIndex = nextCombo.findIndex(
        (entry) => entry.customer_voucher_id === card.id,
      );
      const usageItems = buildComboUsageItemsPayload(normalizedComboItems);

      if (usageItems.length === 0) {
        if (entryIndex >= 0) {
          nextCombo.splice(entryIndex, 1);
        }
      } else if (entryIndex >= 0) {
        nextCombo[entryIndex] = {
          ...nextCombo[entryIndex],
          ...baseEntry,
          usage_items: usageItems,
        };
      } else {
        nextCombo.push({
          ...baseEntry,
          usage_items: usageItems,
        });
      }

      const orderId = await ensureOrderDraft();
      if (orderId) {
        try {
          const didApply = await applyVoucherSnapshot(
            orderId,
            { combo: nextCombo },
            { combo: nextCombo },
            "Cập nhật thẻ combo thất bại.",
          );
          if (!didApply) {
            setPendingVoucherUsage(null);
            return;
          }
          if (comboTotalQuantity > 0) {
            addVoucher([
              {
                voucher_id: card.voucher_id,
                customer_voucher_id: card.id,
                row_version: resolveRowVersion(card),
                detail: card,
              },
            ]);
          }
        } catch (error: any) {
          handleCashierMutationError(error, "Cập nhật thẻ combo thất bại.");
        }
      }
      setPendingVoucherUsage(null);
      return;
    }

    const nextTimes = state.voucher_infor.times.map((entry) => ({
      ...entry,
      usage_items: (entry.usage_items || []).map((item) => ({ ...item })),
    }));
    const entryIndex = nextTimes.findIndex(
      (entry) => entry.customer_voucher_id === card.id,
    );

    if (quantity <= 0) {
      if (entryIndex >= 0) {
        nextTimes.splice(entryIndex, 1);
      }
    }

    const usageItem = {
      qty: quantity,
      service_name: item.name,
      ...(values.serviceEmployeeName
        ? { service_employee_name: values.serviceEmployeeName }
        : {}),
      ...(values.serviceEmployeeNames?.length
        ? { service_employee_names: values.serviceEmployeeNames }
        : {}),
      ...(typeof serviceEmployeeId === "number"
        ? { service_employee_id: serviceEmployeeId }
        : {}),
      ...(serviceEmployeeIds && serviceEmployeeIds.length
        ? { service_employee_ids: serviceEmployeeIds }
        : {}),
    };

    if (quantity > 0 && entryIndex >= 0) {
      const existing = nextTimes[entryIndex];
      const updatedItems = existing.usage_items.length
        ? existing.usage_items.map((item) => {
          if (Number.isFinite(item.service_id)) return item;
          return { ...item, ...usageItem };
        })
        : [usageItem];
      const hasMatch = existing.usage_items.some(
        (item) => !Number.isFinite(item.service_id),
      );
      const nextEntry = {
        ...existing,
        ...baseEntry,
        usage_items: hasMatch ? updatedItems : [...updatedItems, usageItem],
      };
      nextTimes[entryIndex] = nextEntry;
    } else if (quantity > 0) {
      nextTimes.push({
        ...baseEntry,
        usage_items: [usageItem],
      });
    }
    const orderId = await ensureOrderDraft();
    if (orderId) {
      try {
        const didApply = await applyVoucherSnapshot(
          orderId,
          { times: nextTimes },
          { times: nextTimes },
          "Cập nhật thẻ sử dụng thất bại.",
        );
        if (!didApply) {
          setPendingVoucherUsage(null);
          return;
        }
        if (quantity > 0) {
          addVoucher([
            {
              voucher_id: card.voucher_id,
              customer_voucher_id: card.id,
              row_version: resolveRowVersion(card),
              detail: card,
            },
          ]);
        }
      } catch (error: any) {
        handleCashierMutationError(error, "Cập nhật thẻ sử dụng thất bại.");
      }
    }
    setPendingVoucherUsage(null);
  };

  const queryOrderId = useMemo(() => {
    const raw = urlSearchParams.get("order_id");
    return raw ? Number(raw) : 0;
  }, [urlSearchParams]);
  const { data: queryOrderDetail } = useGetOrderDetail(queryOrderId);
  const lastLoadedOrderId = useRef<number | null>(null);

  const customerSearchText = (searchParams.text_search || "").trim();
  const { data: customers } = useCustomers(searchParams, {
    enabled: customerSearchText.length > 0,
  });
  const customersData = useMemo(
    () =>
      customers?.pages.flatMap((page) => page.data.map(transformApiCustomer)) ||
      [],
    [customers],
  );
  const { data: queryCustomerDetail } = useCustomer(
    queryOrderDetail?.items?.customer_id,
  );
  const lastLoadedCustomerId = useRef<number | null>(null);
  const draftWriteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const catalogModalTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const lastDraftSnapshotRef = useRef<string>("");
  const hasRestoredDraftRef = useRef(false);
  const draftKey = useMemo(
    () => buildDraftKey(state.order.id, state.customer.id),
    [state.order.id, state.customer.id],
  );

  const resetLoadedOrderRefs = useCallback(() => {
    lastLoadedOrderId.current = null;
    lastLoadedCustomerId.current = null;
  }, []);

  useEffect(() => {
    setSelectedCustomer(null);
    setIsCustomerInfoModalOpen(false);
    setIsEditCustomerInfoModalOpen(false);
    setIsWalkInCustomer(false);
    setWalkInGender(Gender.Other);
    setWalkInCustomerId(null);
    customerPatch({
      id: 0,
      name: "",
      phone_number: "",
      address: "",
      tier: "",
      points: 0,
      code: "",
      debt: 0,
    });
  }, [customerPatch, selectedBranchId]);

  useEffect(() => {
    lastHandledBlockedOrderRef.current = "";
    if (!queryOrderId) return;
    resetLoadedOrderRefs();
  }, [queryOrderId, resetLoadedOrderRefs]);

  useEffect(() => {
    return () => {
      if (catalogModalTimerRef.current) {
        clearTimeout(catalogModalTimerRef.current);
      }
      if (resetAfterPaymentTimerRef.current) {
        clearTimeout(resetAfterPaymentTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (activeTab === "cards" && !state.customer?.id) {
      setActiveTab("services");
    }
  }, [activeTab, state.customer?.id]);

  useEffect(() => {
    const detail = queryOrderDetail?.items;
    if (!detail || !queryOrderId) return;

    if (!isCashierEditableOrderStatus(detail.status)) {
      const blockedSignature = buildBlockedOrderSignature(detail.id, detail.status);
      if (lastHandledBlockedOrderRef.current === blockedSignature) return;
      lastHandledBlockedOrderRef.current = blockedSignature;
      lockedCashierOrderHandlerRef.current(detail.status, undefined, {
        notify: false,
        orderId: detail.id,
      });
      return;
    }

    lastHandledBlockedOrderRef.current = "";

    if (lastLoadedOrderId.current === detail.id) return;
    lastLoadedOrderId.current = detail.id;

    reset();
    setBranch(detail.branch_id);
    orderPatch({
      id: detail.id,
      code: detail.code,
      row_version: resolveRowVersion(detail),
      cashier_name: detail.created_by_name || detail.created_by,
      created_at: detail.created_date,
      updated_at: detail.updated_date,
      fee_total: detail.fee_total,
      grand_total: detail.grand_total,
      paid_total: detail.paid_total,
      tax_total: detail.tax_total,
      subtotal: detail.subtotal,
      line_discount_total: detail.line_discount_total,
      order_discount_total: detail.order_discount_total,
      coupon_code: detail.coupon_code ?? undefined,
      coupon_discount_total: detail.coupon_discount_total ?? undefined,
      note: detail.note,
    });

    const detailItems =
      (detail as any)?.items ?? (detail as any)?.services ?? [];
    // Hydrate items (services/products)
    if (Array.isArray(detailItems)) {
      const mappedItems: OrderItem[] = detailItems.map((s) => {
        const normalizedDiscount = normalizeLineDiscount(
          s.discount_amount,
          s.discount_percent,
        );
        return {
          id: s.ref_id,
          orderDetailId: s.id,
          name: s.name_snapshot,
          price: s.unit_price,
          quantity: s.qty,
          type: s.type as OrderItemType,
          discountAmount: normalizedDiscount.discountAmount,
          discountPercent: normalizedDiscount.discountPercent,
          originalPrice: s.unit_price,
          serviceEmployeeId: s.service_employee_id || undefined,
          serviceEmployeeIds: s.service_employee_ids || undefined,
          serviceEmployeeName: s.service_employee_name || undefined,
          serviceEmployeeNames: s.service_employee_names || undefined,
          consultantId: s.consultant_employee_id || undefined,
          consultantName: s.consultant_name || undefined,
          salesId: s.sales_employee_id || undefined,
          salesName: s.sales_name || undefined,
          referralId: s.referrer_employee_id || undefined,
          referralName: s.referrer_name || undefined,
        };
      });
      itemsSet(mappedItems);
    }

    const detailVoucherInfor =
      (detail as any)?.voucher_infor ??
      (detail as any)?.items?.voucher_infor ??
      (detail as any)?.data?.voucher_infor;
    if (detailVoucherInfor) {
      voucherInforPatch({
        money: detailVoucherInfor.money ?? [],
        times: detailVoucherInfor.times ?? [],
        combo: detailVoucherInfor.combo ?? [],
      });
    }

    customerPatch({
      id: detail.customer_id,
      name: detail.full_name,
      phone_number: detail.phone_number,
      address: "",
      tier: "",
      points: 0,
      code: "",
      debt: 0,
    });
    const safeName = detail.full_name || "Khách hàng";
    setSelectedCustomer({
      id: detail.customer_id.toString(),
      code: "",
      name: safeName,
      initials: safeName
        .split(/\s+/)
        .filter(Boolean)
        .map((chunk) => chunk[0])
        .join("")
        .toUpperCase()
        .slice(0, 2),
      bgColor: "#4a90e2",
      phone: detail.phone_number || "",
      gender: "",
      source: "",
      referrer: "",
      branches: "",
      address: "",
      tier: "",
      points: 0,
    });
  }, [
    customerPatch,
    orderPatch,
    queryOrderDetail,
    queryOrderId,
    reset,
    resetLoadedOrderRefs,
    setBranch,
    itemsSet,
    voucherInforPatch,
    state.order.id,
  ]);

  useEffect(() => {
    if (!queryOrderId || !queryCustomerDetail) return;
    if (lastLoadedCustomerId.current === queryCustomerDetail.id) return;
    lastLoadedCustomerId.current = queryCustomerDetail.id;
    const mappedCustomer = transformApiCustomer(queryCustomerDetail);
    setSelectedCustomer(mappedCustomer);
    customerPatch({
      id: Number(queryCustomerDetail.id),
      name: queryCustomerDetail.full_name,
      phone_number: queryCustomerDetail.phone_number,
      address:
        `${queryCustomerDetail.address_line}, ${queryCustomerDetail.ward}, ${queryCustomerDetail.district}, ${queryCustomerDetail.city}`.replace(
          /^, |, $|, , /g,
          "",
        ),
      tier: "",
      points: 0,
      code: queryCustomerDetail.code,
      debt: 0,
    });
  }, [customerPatch, queryCustomerDetail, queryOrderId]);

  const { mutateAsync: createOrder, isPending: isCreatePending } =
    useCreateOrder();
  const { mutateAsync: updateOrder, isPending: isUpdatePending } =
    useUpdateOrder();
  const { mutateAsync: addOrderVouchers } = useAddOrderVouchers();
  const { mutateAsync: completeOrder } = useCompleteOrder();
  const { mutateAsync: addOrderItem } = useAddOrderItem();
  const { mutateAsync: updateOrderItem } = useUpdateOrderItem();
  const { mutateAsync: deleteOrderItem } = useDeleteOrderItem();
  const { mutateAsync: createCustomer } = useCustomerCreate();
  const activeCashierOrderId =
    queryOrderId ||
    state.order.id ||
    0;
  const shouldShowCheckoutBar = Boolean(activeCashierOrderId || state.order.code);
  const { mutateAsync: cancelOrder } = useCancelOrder(activeCashierOrderId);

  const resolveOrderCustomer = useCallback(() => {
    if (isWalkInCustomer) {
      const fallbackId =
        typeof state.customer.id === "number" ? state.customer.id : -1;
      return { ...state.customer, id: fallbackId };
    }
    if (selectedCustomer?.id) {
      return {
        id: Number(selectedCustomer.id),
        name: selectedCustomer.name,
        phone_number: selectedCustomer.phone,
        address: selectedCustomer.address || "",
        tier: selectedCustomer.tier || "",
        points: selectedCustomer.points ?? 0,
        code: selectedCustomer.code || "",
        debt: 0,
      };
    }
    if (state.customer.id) return state.customer;
    return null;
  }, [isWalkInCustomer, selectedCustomer, state.customer]);

  const clearOrderIdQueryParam = useCallback(() => {
    const params = new URLSearchParams(urlSearchParams.toString());
    const currentOrderId = Number(params.get("order_id") || 0);
    if (!params.has("order_id")) return;
    params.delete("order_id");
    if (currentOrderId > 0) {
      queryClient.removeQueries({
        queryKey: ["order-detail", currentOrderId],
        exact: true,
      });
    }
    const query = params.toString();
    resetLoadedOrderRefs();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [pathname, queryClient, resetLoadedOrderRefs, router, urlSearchParams]);

  const resetForNewCustomerFlow = useCallback(() => {
    if (typeof window !== "undefined" && draftKey) {
      window.localStorage.removeItem(draftKey);
    }
    reset();
    setIsWalkInCustomer(false);
    setWalkInGender(Gender.Other);
    setWalkInCustomerId(null);
    setSelectedCustomer(null);
    setSelectedServiceCards([]);
    setPendingOrderDiscount(null);
    setShowPaymentModal(false);
    setSearchParams({
      page_size: 20,
      branch_ids: selectedBranchId ? [selectedBranchId] : undefined,
    });
    clearOrderIdQueryParam();
  }, [clearOrderIdQueryParam, draftKey, reset, selectedBranchId]);

  const handleLockedCashierOrder = useCallback(
    (
      status?: number | null,
      rawMessage?: string | null,
      options?: { notify?: boolean; orderId?: number | null },
    ) => {
      const blockedOrderId =
        Number(
          options?.orderId ??
          queryOrderId ??
          state.order.id ??
          queryOrderDetail?.items?.id ??
          0,
        ) || 0;
      lastHandledBlockedOrderRef.current = buildBlockedOrderSignature(
        blockedOrderId,
        status,
        rawMessage,
      );
      setEditItem(null);
      setPendingAddItem(null);
      setPendingVoucherUsage(null);
      resetForNewCustomerFlow();
      if (options?.notify !== false && !isResettingAfterPaymentRef.current) {
        toast(getCashierBlockedOrderMessage(status, rawMessage));
      }
    },
    [queryOrderDetail?.items?.id, queryOrderId, resetForNewCustomerFlow, state.order.id],
  );

  useEffect(() => {
    lockedCashierOrderHandlerRef.current = handleLockedCashierOrder;
  }, [handleLockedCashierOrder]);

  const handleCashierMutationError = useCallback(
    (error: any, fallbackMessage: string, status?: number | null) => {
      const message = extractApiErrorMessage(error, fallbackMessage);
      if (isCashierBlockedOrderMessage(message)) {
        handleLockedCashierOrder(status, message);
        return;
      }
      toast.error(message);
    },
    [handleLockedCashierOrder],
  );

  const ensureEditableCashierOrder = useCallback(
    async (orderId: number) => {
      const detailResponse = await queryClient.fetchQuery({
        queryKey: ["order-detail", orderId],
        queryFn: () => getDetail(orderId),
        staleTime: 0,
      });
      const detail = detailResponse?.items;
      if (!detail) return null;
      if (!isCashierEditableOrderStatus(detail.status)) {
        handleLockedCashierOrder(detail.status, undefined, {
          notify: false,
          orderId,
        });
        return null;
      }
      return detail;
    },
    [handleLockedCashierOrder, queryClient],
  );

  const applyVoucherSnapshot = useCallback(
    async (
      orderId: number,
      voucherInfor: {
        money?: typeof state.voucher_infor.money;
        times?: typeof state.voucher_infor.times;
        combo?: typeof state.voucher_infor.combo;
      },
      localVoucherInfor: Partial<typeof state.voucher_infor>,
      fallbackMessage: string,
    ) => {
      const response = await addOrderVouchers({
        id: orderId,
        data: {
          ...(voucherInfor.money !== undefined
            ? { money: voucherInfor.money }
            : {}),
          ...(voucherInfor.times !== undefined
            ? { times: voucherInfor.times }
            : {}),
          ...(voucherInfor.combo !== undefined
            ? { combo: voucherInfor.combo }
            : {}),
        },
      });

      if (!ensureApiSuccess(response, fallbackMessage)) {
        return false;
      }

      await handleVoucherMutationSuccess(orderId, response, localVoucherInfor);
      return true;
    },
    [
      addOrderVouchers,
      ensureApiSuccess,
      handleVoucherMutationSuccess,
      state.voucher_infor.combo,
      state.voucher_infor.money,
      state.voucher_infor.times,
    ],
  );

  useEffect(() => {
    if (!draftKey || hasRestoredDraftRef.current) return;
    if (queryOrderId) return;
    if (state.order.id || !state.customer.id) return;
    const raw = localStorage.getItem(draftKey);
    if (!raw) {
      hasRestoredDraftRef.current = true;
      return;
    }
    try {
      const parsed = JSON.parse(raw);
      if (parsed?.state) hydrate(parsed.state);
    } catch {
      // Ignore malformed drafts
    } finally {
      hasRestoredDraftRef.current = true;
    }
  }, [draftKey, hydrate, queryOrderId, state.customer.id, state.order.id]);

  useEffect(() => {
    if (!draftKey || !state.customer.id) return;
    if (draftWriteTimerRef.current) clearTimeout(draftWriteTimerRef.current);
    draftWriteTimerRef.current = setTimeout(() => {
      const stateSnapshot = JSON.stringify(state);
      if (stateSnapshot === lastDraftSnapshotRef.current) return;
      lastDraftSnapshotRef.current = stateSnapshot;
      const snapshot = JSON.stringify({ state, saved_at: Date.now() });
      localStorage.setItem(draftKey, snapshot);
    }, 300);
    return () => {
      if (draftWriteTimerRef.current) clearTimeout(draftWriteTimerRef.current);
    };
  }, [draftKey, state, state.customer.id]);

  const { data: overview, isLoading: isLoadingOverview } = useOrderOverview({
    branch_id: canUseBranch ? (selectedBranchId ?? undefined) : undefined,
  });

  const orderStats = overview?.items || {
    total_orders: 0,
    completed_orders: 0,
    processing_orders: 0,
    cancelled_orders: 0,
    pending_payment_orders: 0,
    total_debt: 0,
    revenue: 0,
    completed_rate: 0,
  };

  const moneyCardTotal = useMemo(() => {
    const vouchers = Array.isArray(state.voucher) ? state.voucher : [];
    const selectedMoneyIds = new Set(
      state.voucher_infor.money.map((entry) => entry.customer_voucher_id),
    );
    return vouchers.reduce((sum, voucher) => {
      if (voucher.detail?.type !== CardType.ByAmount) return sum;
      const customerId =
        voucher.customer_voucher_id ?? voucher.detail?.id ?? voucher.voucher_id;
      if (!selectedMoneyIds.has(customerId)) return sum;
      return sum + (voucher.detail.remaining_balance ?? 0);
    }, 0);
  }, [state.voucher, state.voucher_infor.money]);

  const payableAmount = useMemo(
    () => Math.max(state.order.grand_total || 0, 0),
    [state.order.grand_total],
  );

  const resetDiscountsForMoneyCardUsage = useCallback(() => {
    const hasItemDiscounts = state.items.some(
      (item) =>
        typeof item.discountAmount === "number" ||
        typeof item.discountPercent === "number",
    );

    if (hasItemDiscounts) {
      itemsSet(
        state.items.map((item) => ({
          ...item,
          discountAmount: undefined,
          discountPercent: undefined,
        })),
      );
    }

    setPendingOrderDiscount(null);
    orderPatch({
      line_discount_total: 0,
      line_discount_rate: 0,
      order_discount_total: 0,
      order_discount_rate: 0,
      coupon_code: "",
      coupon_discount_total: 0,
    });
  }, [itemsSet, orderPatch, state.items]);

  useEffect(() => {
    const hasSelectedMoneyCards = state.voucher_infor.money.length > 0;
    const currentReduce = Math.max(state.order.money_card_reduce || 0, 0);
    const maxReduce = hasSelectedMoneyCards
      ? Math.min(payableAmount, moneyCardTotal)
      : 0;
    const nextReduce = !hasSelectedMoneyCards
      ? 0
      : currentReduce <= 0
        ? maxReduce
        : Math.min(currentReduce, maxReduce);

    if (currentReduce === nextReduce) return;
    orderPatch({ money_card_reduce: nextReduce });
  }, [
    moneyCardTotal,
    orderPatch,
    payableAmount,
    state.voucher_infor.money.length,
    state.order.money_card_reduce,
  ]);

  const handleCreateOrder = useCallback(async (
    onCreated?: (orderId: number) => void,
    options?: { isGuest?: boolean; gender?: Gender },
  ) => {
    const isGuest = !!options?.isGuest;
    const guestGender = options?.gender ?? Gender.Other;
    const walkInCustomer = {
      id: -1,
      name: "Khách lẻ",
      phone_number: "",
      address: "",
      tier: "",
      points: 0,
      code: "GUEST",
      debt: 0,
    };
    if (!selectedBranchId) {
      toast.error("Vui lòng chọn chi nhánh");
      return null;
    }
    if (!isBranchAllowed) {
      toast.error("Chi nhánh đã chọn không hợp lệ với tài khoản thu ngân.");
      return null;
    }
    if (isGuest && (guestGender === undefined || guestGender === null)) {
      toast.error("Vui lòng chọn giới tính cho khách vãng lai.");
      return null;
    }
    let customer = isGuest ? walkInCustomer : resolveOrderCustomer();
    if (isGuest) {
      try {
        if (!walkInCustomerId) {
          const created = await createCustomer({
            gender: guestGender,
            ...(selectedBranchId ? { branch_ids: [selectedBranchId] } : {}),
          });
          const newId =
            created?.id ??
            created?.customer_id ??
            created?.items?.id ??
            created?.items?.customer_id ??
            created?.data?.id;
          if (!Number.isFinite(newId)) {
            toast.error("Tạo khách lẻ thất bại. Vui lòng thử lại.");
            return null;
          }
          const createdName =
            created?.full_name ??
            created?.items?.full_name ??
            created?.data?.full_name ??
            walkInCustomer.name;
          const createdPhone =
            created?.phone_number ??
            created?.items?.phone_number ??
            created?.data?.phone_number ??
            walkInCustomer.phone_number;
          setWalkInCustomerId(Number(newId));
          customer = {
            ...walkInCustomer,
            id: Number(newId),
            name: createdName,
            phone_number: createdPhone || "",
          };
        } else {
          customer = {
            ...walkInCustomer,
            id: walkInCustomerId,
            name: state.customer.name || walkInCustomer.name,
            phone_number: state.customer.phone_number || "",
          };
        }
      } catch (error: any) {
        toast.error(
          error?.response?.data?.error_message ||
          "Không thể tạo khách lẻ. Vui lòng thử lại.",
        );
        return null;
      }
    }
    if (!customer) {
      toast.error("Vui lòng chọn khách hàng");
      return null;
    }
    setIsWalkInCustomer(isGuest);
    if (!isGuest) {
      setWalkInGender(Gender.Other);
      setWalkInCustomerId(null);
    } else {
      setWalkInGender(guestGender);
      customerPatch(customer);
      setSelectedCustomer(null);
    }
    const orderPayload = {
      customer_id: Number(customer.id),
      branch_id: selectedBranchId,
      isWalkInCustomer: isGuest,
      ...(isGuest ? { walkInGender: guestGender } : {}),
    };
    try {
      const data: ICreateOrderResponse = await createOrder(orderPayload);
      const createdOrder = data.items;
      const createdCustomerId = Number(createdOrder.customer_id);
      customerPatch({
        ...customer,
        id: isGuest ? createdCustomerId || -1 : createdCustomerId,
        name:
          (createdOrder as any)?.full_name ||
          customer?.name ||
          walkInCustomer.name,
        phone_number:
          (createdOrder as any)?.phone_number ||
          customer?.phone_number ||
          "",
      });
      setBranch(createdOrder.branch_id);
      orderPatch({
        id: createdOrder.order_id,
        code: createdOrder?.order?.code,
        row_version: resolveRowVersion(createdOrder?.order),
        cashier_name:
          createdOrder?.order?.created_by_name ||
          createdOrder?.order?.created_by,
        created_at: createdOrder.created_date,
        updated_at: createdOrder.updated_date,
      });
      onCreated?.(createdOrder.order_id);
      return createdOrder.order_id;
    } catch {
      toast.error("Tạo đơn hàng thất bại!");
      return null;
    }
  }, [
    canUseBranch,
    createCustomer,
    createOrder,
    customerPatch,
    isBranchAllowed,
    isCashierRole,
    isWalkInCustomer,
    orderPatch,
    resolveOrderCustomer,
    selectedBranchId,
    setBranch,
    state.customer.name,
    state.customer.phone_number,
    state.order.code,
    state.order.id,
    walkInCustomerId,
    walkInGender,
  ]);

  const resolveActiveOrderId = () => activeCashierOrderId;

  const ensureOrderDraft = async () => {
    const activeOrderId = resolveActiveOrderId();
    if (activeOrderId) {
      const detail = await ensureEditableCashierOrder(activeOrderId);
      if (!detail) {
        return null;
      }
      if (activeOrderId !== state.order.id) {
        orderPatch({ id: activeOrderId });
      }
      return activeOrderId;
    }
    const orderId = await handleCreateOrder(
      undefined,
      isWalkInCustomer ? { isGuest: true, gender: walkInGender } : undefined,
    );
    return orderId ?? null;
  };

  const handleServiceCardSelect = (cards: any[], cardValue: number) => {
    setSelectedServiceCards(cards);
    // Add selected cards to order items
    // const cardItems: OrderItem[] = cards.map((card) => ({
    //   id: card.id,
    //   name: card.name,
    //   price: cardValue / cards.length, // Distribute value across cards
    //   quantity: 1,
    //   type: OrderItemType.Voucher,
    // }));

    // itemAdd(cardItems);
  };

  const handlePendingOrderSelect = (order: IOrderListItem) => {
    closeTransientCashierOverlays();
    resetLoadedOrderRefs();
    reset();
    setIsWalkInCustomer(false);
    setWalkInGender(Gender.Other);
    setWalkInCustomerId(null);
    setSelectedCustomer(null);
    setSelectedServiceCards([]);
    setPendingOrderDiscount(null);
    setShowPaymentModal(false);
    const params = new URLSearchParams(urlSearchParams.toString());
    params.set("order_id", String(order.order_id));
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const handleCustomerSearch = (searchTerm: string) => {
    setShowCustomerSearchDropdown(true);
    setSearchParams((prev) => ({
      ...prev,
      page_size: 20,
      text_search: searchTerm,
      name: undefined,
      phone_number: undefined,
      code: undefined,
    }));
  };

  const handleSelectCustomer = (customer: Customer) => {
    resetForNewCustomerFlow();
    setCustomerModalMode("info");
    setIsWalkInCustomer(false);
    setWalkInGender(Gender.Other);
    setWalkInCustomerId(null);
    setSelectedCustomer(customer);
    setSearchParams({
      page_size: 20,
      branch_ids: selectedBranchId ? [selectedBranchId] : undefined,
    });
    setIsCustomerInfoModalOpen(true);
  };

  const resetAfterPayment = () => {
    isResettingAfterPaymentRef.current = true;
    if (resetAfterPaymentTimerRef.current) {
      clearTimeout(resetAfterPaymentTimerRef.current);
    }
    resetAfterPaymentTimerRef.current = setTimeout(() => {
      isResettingAfterPaymentRef.current = false;
    }, 800);
    if (typeof window !== "undefined" && draftKey) {
      window.localStorage.removeItem(draftKey);
    }
    resetLoadedOrderRefs();
    reset();
    setIsWalkInCustomer(false);
    setWalkInGender(Gender.Other);
    setWalkInCustomerId(null);
    setSelectedCustomer(null);
    setSelectedServiceCards([]);
    setActiveTab("services");
    // setIsPaymentSectionExpanded(false);
    setSearchParams({
      page_size: 20,
      branch_ids: selectedBranchId ? [selectedBranchId] : undefined,
    });
    clearOrderIdQueryParam();
  };

  const validateEmployeeAssignments = () => {
    // Nhân viên không còn bắt buộc cho bất kỳ loại item nào.
    return true;
  };

  const handlePaymentComplete = useCallback(
    async (paymentData: {
      method: PaymentMethod;
      refCode: string;
      note?: string;
      paidTotal: number;
      paymentInfo?: {
        receiver_branch_id?: number;
        receiver_branch_bank_account_id?: number;
        receiver_bank_name?: string;
        receiver_account_number?: string;
        receiver_account_name?: string;
        transfer_at?: string;
      };
      additionalPayments?: {
        method: PaymentMethod;
        amount: number;
        ref_code?: string;
        receiver_branch_id?: number;
        receiver_branch_bank_account_id?: number;
        receiver_bank_name?: string;
        receiver_account_number?: string;
        receiver_account_name?: string;
        transfer_at?: string;
      }[];
    }) => {
      // Prevent double submission
      if (isUpdatePending || isCreatePending) return;

      if (!validateEmployeeAssignments()) {
        setShowPaymentModal(false);
        return;
      }

      const submitComplete = async (orderId: number) => {
        const totalCollected =
          paymentData.method === PaymentMethod.Multiple
            ? (paymentData.additionalPayments || []).reduce(
              (sum, entry) => sum + (entry.amount || 0),
              0,
            )
            : paymentData.paidTotal;

        const stateForSubmit = pendingOrderDiscount
          ? {
            ...state,
            order: {
              ...state.order,
              order_discount_total: pendingOrderDiscount.amount,
              order_discount_rate: pendingOrderDiscount.percent,
            },
          }
          : state;
        try {
          const additionalPayments =
            paymentData.method === PaymentMethod.Multiple
              ? (paymentData.additionalPayments || [])
                .filter((payment) => payment.amount > 0)
                .map((payment) => ({
                  method: payment.method,
                  amount: payment.amount,
                  ...(payment.ref_code ? { ref_code: payment.ref_code } : {}),
                  ...(payment.method === PaymentMethod.BankTransfer ||
                    payment.method === PaymentMethod.CreditCard
                    ? {
                      receiver_branch_id: payment.receiver_branch_id,
                      receiver_branch_bank_account_id:
                        payment.receiver_branch_bank_account_id,
                      receiver_bank_name: payment.receiver_bank_name,
                      receiver_account_number:
                        payment.receiver_account_number,
                      receiver_account_name: payment.receiver_account_name,
                      transfer_at: payment.transfer_at,
                    }
                    : {}),
                }))
              : [];

          const stateForSubmitWithConcurrency =
            await buildStateWithLatestConcurrency(orderId, stateForSubmit);
          if (!stateForSubmitWithConcurrency) {
            return;
          }
          const updatePayload = buildOrderFullUpdatePayload(
            stateForSubmitWithConcurrency,
            createClientRequestId(),
            false,
          );
          updatePayload.order_infor.paid_total = 0;
          const orderResponse = await updateOrder({
            id: orderId,
            data: updatePayload,
            silent: true,
          });
          if (!ensureApiSuccess(orderResponse, "Cập nhật đơn hàng thất bại.")) {
            return;
          }
          applyOrderSummary(extractOrderSummary(orderResponse));
          const latestRowVersion = await syncLatestOrderRowVersion(
            orderId,
            orderResponse,
          );
          if (!latestRowVersion) {
            throw new Error(
              "Không thể đồng bộ phiên bản đơn hàng mới nhất trước khi hoàn tất.",
            );
          }

          const confirmPayload: {
            voucher_infor?: NonNullable<
              ReturnType<typeof buildVoucherInforPayload>
            >;
            additional_payment?: number;
            additional_payments?: {
              method: PaymentMethod;
              amount: number;
              ref_code?: string;
              receiver_branch_id?: number;
              receiver_branch_bank_account_id?: number;
              receiver_bank_name?: string;
              receiver_account_number?: string;
              receiver_account_name?: string;
              transfer_at?: string;
            }[];
            payment_method?: PaymentMethod;
            ref_code?: string;
            receiver_branch_id?: number;
            receiver_branch_bank_account_id?: number;
            receiver_bank_name?: string;
            receiver_account_number?: string;
            receiver_account_name?: string;
            transfer_at?: string;
            completion_note?: string;
            row_version?: string;
          } = {};

          const voucherInfor = buildVoucherInforPayload(
            stateForSubmitWithConcurrency,
          );
          if (voucherInfor) {
            confirmPayload.voucher_infor = voucherInfor;
          }

          if (paymentData.method === PaymentMethod.Multiple) {
            if (additionalPayments.length) {
              confirmPayload.additional_payments = additionalPayments;
            }
          } else {
            confirmPayload.additional_payment = paymentData.paidTotal;
            confirmPayload.payment_method = paymentData.method;
            if (paymentData.refCode) {
              confirmPayload.ref_code = paymentData.refCode;
            }
            if (
              paymentData.method === PaymentMethod.BankTransfer ||
              paymentData.method === PaymentMethod.CreditCard
            ) {
              Object.assign(confirmPayload, paymentData.paymentInfo || {});
            }
          }

          if (paymentData.note) {
            confirmPayload.completion_note = paymentData.note;
          }
          confirmPayload.row_version = latestRowVersion;

          const confirmResponse = await completeOrder({
            id: orderId,
            data: confirmPayload,
            silent: true,
          });
          if (!ensureApiSuccess(confirmResponse, "Xác nhận thanh toán thất bại.")) {
            return;
          }
          applyOrderSummary(extractOrderSummary(confirmResponse));
          applyVoucherInforFromResponse(confirmResponse);
          await syncLatestOrderRowVersion(orderId, confirmResponse);

          queryClient.invalidateQueries({
            queryKey: ["list-orders"],
          });
          queryClient.invalidateQueries({
            queryKey: ["customer-vouchers"],
          });
          queryClient.invalidateQueries({
            queryKey: ["customer-voucher"],
          });
          queryClient.invalidateQueries({
            queryKey: ["used-vouchers"],
          });
          queryClient.invalidateQueries({
            queryKey: ["product-list"],
          });

          const purchasedCards = state.items
            .filter(
              (item) => item.type === OrderItemType.Voucher && item.price > 0,
            )
            .map((item, index) => ({
              id: `${item.id}-${index}`,
              name: item.name,
              type: "Thẻ dịch vụ",
              sellingPrice: item.price,
              value: item.quantity,
              cardCode: item.code,
            }));

          if (purchasedCards.length > 0) {
            setPurchasedCardsSnapshot(purchasedCards);
            setShowPurchasedCardsModal(true);
          }
          resetAfterPayment();

          toast.success("Thanh toán thành công!");
        } catch (error: any) {
          const errorMessage = extractApiErrorMessage(
            error,
            "Xác nhận thanh toán thất bại.",
          );
          if (
            error?.message?.includes("đã được cập nhật bởi người dùng khác") ||
            error?.message?.includes("Lỗi đồng bộ dữ liệu")
          ) {
            const debugInfo =
              error?.message?.match(/\[.*?\]/g)?.join(" ") || "";
            toast.error(
              `Đơn hàng đã được cập nhật bởi người khác. Vui lòng tải lại trang... ${debugInfo}`,
              {
                duration: 8000,
                action: {
                  label: "Sao chép Lỗi",
                  onClick: () => {
                    navigator.clipboard.writeText(error.message);
                    toast.success("Đã sao chép lỗi!");
                  },
                },
              },
            );
            queryClient.invalidateQueries({
              queryKey: ["order-detail", orderId],
            });
            queryClient.invalidateQueries({
              queryKey: ["customer-vouchers"],
            });
            queryClient.invalidateQueries({
              queryKey: ["customer-voucher"],
            });
            queryClient.invalidateQueries({
              queryKey: ["used-vouchers"],
            });
            queryClient.invalidateQueries({
              queryKey: ["product-list"],
            });
            lastLoadedOrderId.current = null;
          } else if (isCashierBlockedOrderMessage(errorMessage)) {
            handleLockedCashierOrder(
              queryOrderDetail?.items?.status,
              errorMessage,
            );
            return;
          } else {
            toast.error(
              "Xác nhận thanh toán thất bại. Vui lòng kiểm tra lại thông tin!\n\n" +
              errorMessage,
            );
          }
        } finally {
          setShowPaymentModal(false);
        }
      };

      if (activeCashierOrderId) {
        await submitComplete(activeCashierOrderId);
        return;
      }

      handleCreateOrder((orderId) => {
        if (orderId) void submitComplete(orderId);
      });
    },
    [
      applyOrderSummary,
      applyVoucherInforFromResponse,
      activeCashierOrderId,
      buildStateWithLatestConcurrency,
      completeOrder,
      extractOrderSummary,
      handleCreateOrder,
      isCreatePending,
      isUpdatePending,
      pendingOrderDiscount,
      resetAfterPayment,
      state,
      syncLatestOrderRowVersion,
      updateOrder,
      validateEmployeeAssignments,
    ],
  );

  const validateOrder = () => {
    // 1. Check Customer
    if (!state.customer.id) {
      toast.error("Vui lòng chọn khách hàng");
      return false;
    }
    if (
      isWalkInCustomer &&
      (state.voucher_infor.money.length ||
        state.voucher_infor.times.length ||
        state.voucher_infor.combo.length)
    ) {
      toast.error("Khách vãng lai không được sử dụng thẻ/voucher.");
      return false;
    }

    // 2. Check Items/Payment
    const hasItems = state.items.length > 0;
    const hasMoneyCard =
      state.voucher_infor.money.length > 0 ||
      (state.order.money_card_reduce && state.order.money_card_reduce > 0);
    const hasUsageCards =
      state.voucher_infor.times.length > 0 ||
      state.voucher_infor.combo.length > 0;

    if (!hasItems && !hasMoneyCard && !hasUsageCards) {
      toast.error("Đơn hàng chưa có dịch vụ, sản phẩm hoặc thanh toán");
      return false;
    }

    return true;
  };

  const handlePaymentClick = async () => {
    if (!validateOrder()) return;
    if (isUpdatePending || isCreatePending) return;

    if (
      isWalkInCustomer &&
      (state.voucher_infor.money.length ||
        state.voucher_infor.times.length ||
        state.voucher_infor.combo.length)
    ) {
      toast.error("Khách vãng lai không được sử dụng thẻ/voucher.");
      return;
    }

    const orderId = await ensureOrderDraft();
    if (!orderId) return;

    try {
      const stateWithConcurrency = await buildStateWithLatestConcurrency(
        orderId,
        state,
      );
      if (!stateWithConcurrency) {
        return;
      }
      const voucherInfor =
        isWalkInCustomer && !stateWithConcurrency.voucher_infor.money.length
          ? null
          : buildVoucherInforPayload(stateWithConcurrency);
      const updatePayload = buildOrderFullUpdatePayload(
        stateWithConcurrency,
        createClientRequestId(),
        false,
      );
      if (voucherInfor) {
        Object.assign(updatePayload, { voucher_infor: voucherInfor });
      }
      const orderResponse = await updateOrder({
        id: orderId,
        data: updatePayload,
        silent: true,
      });
      if (!ensureApiSuccess(orderResponse, "Cập nhật đơn hàng thất bại!!!")) {
        return;
      }
      applyOrderSummary(extractOrderSummary(orderResponse));
      applyVoucherInforFromResponse(orderResponse);
    } catch (error: any) {
      const message = extractApiErrorMessage(
        error,
        "Cập nhật đơn hàng thất bại!!!",
      );
      console.error("Update order before payment failed:", error);
      if (isCashierBlockedOrderMessage(message)) {
        handleLockedCashierOrder(queryOrderDetail?.items?.status, message);
        return;
      }
      toast.error(message);
      return;
    }

    setShowPaymentModal(true);
  };

  const handlePromotionApply = (promotion: IPromotionListItem) => {
    // Apply promotion discount to order
    // You can customize this logic based on your promotion structure
    orderPatch({
      order_discount_rate: 0, // Set based on promotion.discount_value
      order_discount_total: 0, // Calculate based on promotion rules
    });
    setShowPromotionModal(false);
    toast.success(`Đã áp dụng mã giảm giá: ${promotion.name}`);
  };

  const handleDiscountApply = (
    discountPercent: number,
    discountAmount: number,
    usePoints: boolean,
    source: "percent" | "amount",
  ) => {
    const baseAfterLineDiscount = Math.max(
      0,
      (state.order.subtotal || 0) - (state.order.line_discount_total || 0),
    );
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

    setPendingOrderDiscount({
      amount: normalizedAmount,
      percent: source === "amount" ? 0 : normalizedPercent,
    });
  };

  const handleVoucherApply = (voucher: any) => {
    setShowVoucherModal(false);
  };

  const openServiceCardModal = () => {
    if (isWalkInCustomer) {
      toast.error("Khách vãng lai không thể sử dụng thẻ/voucher.");
      return;
    }
    const totalDiscount =
      (state.order.line_discount_total || 0) +
      ((pendingOrderDiscount?.amount ?? state.order.order_discount_total) || 0) +
      (state.order.coupon_discount_total || 0);
    if (totalDiscount > 0) {
      setMoneyCardDialog({
        mode: "confirm-reset",
        message:
          "Chọn thanh toán bằng thẻ tiền sẽ xóa toàn bộ giảm giá dòng hàng, giảm giá đơn và coupon của đơn này. Bạn có muốn tiếp tục không?",
      });
      return;
    }
    setShowServiceCardModal(true);
  };

  const addServiceToOrder = (service: IServiceListItem) => {
    const serviceInOrder = state.items.find(
      (item) =>
        item.id === service.id && item.type === OrderItemType.ServiceSession,
    );
    openAddQuantityModal({ kind: "service", item: service });
  };

  const addProductToOrder = (product: IProductListItem) => {
    const productInOrder = state.items.find(
      (item) => item.id === product.id && item.type === OrderItemType.Product,
    );
    openAddQuantityModal({ kind: "product", item: product });
  };

  const addToPurchaseVoucher = (voucher: IVoucherItem) => {
    if (isWalkInCustomer) {
      toast.error("Khách vãng lai không thể mua hoặc sử dụng thẻ/voucher.");
      return;
    }
    openAddQuantityModal({ kind: "voucher", item: voucher });
  };

  const renderCatalogContent = useCallback(
    (gridClassName?: string) => (
      <div className="flex-1 overflow-auto bg-gray-50">
        {activeTab === "services" && (
          <ServiceList
            onAdd={!!state.customer.id ? addServiceToOrder : undefined}
            gridClassName={gridClassName}
          />
        )}

        {activeTab === "products" && (
          <ProductList
            onAdd={(product) => {
              if (!state.customer.id) {
                toast.error("Vui lòng chọn khách hàng trước khi thêm sản phẩm.");
                return;
              }
              addProductToOrder(product);
            }}
            gridClassName={gridClassName}
            branchId={selectedBranchId}
          />
        )}
        {activeTab === "cards" &&
          !!state.customer?.id && (
            <div className="space-y-3 p-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Tìm kiếm thẻ theo tên hoặc mã"
                  value={cardSearchTerm}
                  onChange={(event) => setCardSearchTerm(event.target.value)}
                  className="pl-10 text-sm bg-white"
                />
              </div>
              {/* <CollapsibleCardSection
              title="THẺ KHÁCH ĐANG ĐƯỢC GÁN"
              headerColor="bg-orange-50"
              borderColor="border-orange-200"
              icon={<Gift className="w-4 h-4 text-orange-600" />}
              defaultExpanded={true}
            >
              <OwnedCards
                selectedCustomer={state.customer}
                searchTerm={cardSearchTerm}
                branchId={selectedBranchId}
                selectedVoucherIds={state.items
                  .filter(
                    (item) =>
                      item.type === OrderItemType.Voucher &&
                      item.isAssignedVoucher,
                  )
                  .map((item) => item.id)}
                onSelect={async (usedVoucher) => {
                  if (
                    state.items.some(
                      (item) =>
                        item.type === OrderItemType.Voucher &&
                        item.isAssignedVoucher &&
                        item.id === usedVoucher.voucher_id,
                    )
                  ) {
                    return;
                  }
                  // Convert IUsedVoucher to OrderItem format
                  const newItem: OrderItem = {
                    id: usedVoucher.voucher_id,
                    name: usedVoucher.voucher_name,
                    price: usedVoucher.price || 0,
                    quantity: 1,
                    type: OrderItemType.Voucher,
                    code: usedVoucher.code || "",
                    isAssignedVoucher: true,
                    customerVoucherId: usedVoucher.id,
                    voucherRowVersion:
                      usedVoucher.row_version ?? usedVoucher.rowVersion,
                    voucherType: usedVoucher.type,
                  };
                  const orderId = await ensureOrderDraft();
                  if (!orderId) {
                    itemAdd(newItem);
                    return;
                  }
                  try {
                    const response: any = await addOrderItem({
                      id: orderId,
                      data: buildOrderItemPayload(newItem),
                    });
                    const itemId =
                      response?.items?.data?.items?.[0]?.id ??
                      response?.items?.items?.[0]?.id ??
                      response?.items?.data?.items?.[0]?.order_detail_id;
                    applyOrderSummary(extractOrderSummary(response));
                    itemAdd({ ...newItem, orderDetailId: itemId });
                  } catch (error: any) {
                    handleCashierMutationError(
                      error,
                      "Thêm sản phẩm thất bại. Vui lòng thử lại.",
                    );
                    return;
                  }
                }}
              />
            </CollapsibleCardSection> */}

              <CollapsibleCardSection
                title="THẺ ĐÃ MUA"
                headerColor="bg-emerald-50"
                borderColor="border-emerald-200"
                icon={<CreditCard className="w-4 h-4 text-emerald-600" />}
                defaultExpanded={true}
              >
                <PurchasedCards
                  selectedCustomer={state.customer}
                  searchTerm={cardSearchTerm}
                  branchId={selectedBranchId}
                  onUseCards={(card) => {
                    setPendingVoucherUsage({
                      card,
                      item: {
                        id: card.id,
                        name: card.voucher_name,
                        price: 0,
                        quantity: 1,
                        type: OrderItemType.Voucher,
                        voucherId: card.voucher_id,
                        code: card.code || "",
                        sourceVoucherId: card.id,
                        sourceVoucherName: card.voucher_name,
                        sourceVoucherCode: card.code || undefined,
                        voucherType: card.type,
                      },
                    });
                  }}
                />
              </CollapsibleCardSection>

              <CollapsibleCardSection
                title="THẺ BÁN CHO KHÁCH HÀNG"
                headerColor="bg-blue-50"
                borderColor="border-blue-200"
                icon={<CreditCard className="w-4 h-4 text-blue-600" />}
                defaultExpanded={true}
              >
                <AvailableCards
                  customerId={state.customer.id}
                  onSelect={addToPurchaseVoucher}
                  searchTerm={cardSearchTerm}
                  branchId={selectedBranchId}
                />
              </CollapsibleCardSection>
            </div>
          )}
        {activeTab === "cards" && !state.customer?.id && (
          <div className="flex h-full items-center justify-center p-6">
            <div className="max-w-sm text-center">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-blue-100">
                <Gift className="h-7 w-7 text-blue-600" />
              </div>
              <div className="text-sm font-semibold text-slate-800">
                Chưa chọn khách hàng
              </div>
              <div className="mt-1 text-xs leading-5 text-slate-500">
                Hãy chọn khách hàng để xem thẻ dịch vụ, hoặc quay lại tab Dịch vụ để tạo đơn mới.
              </div>
              <Button
                type="button"
                variant="outline"
                className="mt-4"
                onClick={() => setActiveTab("services")}
              >
                Về tab Dịch vụ
              </Button>
            </div>
          </div>
        )}
      </div>
    ),
    [activeTab, state, selectedBranchId, cardSearchTerm],
  );

  const renderCatalogPanel = useCallback(
    (variant: "desktop" | "sheet") => {
      const tabs =
        variant === "sheet" ? (
          <div className="flex-shrink-0 bg-white border-b border-gray-200 px-4 py-3">
            <div className="flex items-center gap-2 rounded-full bg-gray-100 p-1">
              <button
                onClick={() => setActiveTab("services")}
                className={`flex-1 flex items-center justify-center gap-2 rounded-full px-3 py-2 text-xs font-semibold transition-all ${activeTab === "services"
                  ? "bg-white text-blue-700 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
                  }`}
              >
                <Package className="w-4 h-4" />
                Dịch vụ
              </button>
              <button
                onClick={() => setActiveTab("products")}
                className={`flex-1 flex items-center justify-center gap-2 rounded-full px-3 py-2 text-xs font-semibold transition-all ${activeTab === "products"
                  ? "bg-white text-blue-700 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
                  }`}
              >
                <ShoppingCart className="w-4 h-4" />
                Sản phẩm
              </button>
              {!!state.customer?.id && (
                <button
                  onClick={() => setActiveTab("cards")}
                  className={`flex-1 flex items-center justify-center gap-2 rounded-full px-3 py-2 text-xs font-semibold transition-all ${activeTab === "cards"
                    ? "bg-white text-blue-700 shadow-sm"
                    : "text-gray-600 hover:text-gray-900"
                    }`}
                >
                  <Gift className="w-4 h-4" />
                  Thẻ dịch vụ
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="flex-shrink-0 bg-white border-b-2 border-gray-200">
            <div className="flex">
              <button
                onClick={() => setActiveTab("services")}
                className={`flex-1 px-3 py-3 text-sm font-semibold transition-all ${activeTab === "services"
                  ? "bg-white text-blue-600 border-b-3 border-blue-600 shadow-sm"
                  : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                  }`}
              >
                <Package className="w-4 h-4 inline mr-2" />
                Dịch vụ
              </button>
              <button
                onClick={() => setActiveTab("products")}
                className={`flex-1 px-3 py-3 text-sm font-semibold transition-all ${activeTab === "products"
                  ? "bg-white text-blue-600 border-b-3 border-blue-600 shadow-sm"
                  : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                  }`}
              >
                <ShoppingCart className="w-4 h-4 inline mr-2" />
                Sản phẩm
              </button>
              {!!state.customer?.id && (
                <button
                  onClick={() => setActiveTab("cards")}
                  className={`flex-1 px-3 py-3 text-sm font-semibold transition-all ${activeTab === "cards"
                    ? "bg-white text-blue-600 border-b-3 border-blue-600 shadow-sm"
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                    }`}
                >
                  <Gift className="w-4 h-4 inline mr-2" />
                  Thẻ dịch vụ
                </button>
              )}
            </div>
          </div>
        );

      return (
        <div className="flex flex-col h-full bg-gray-50">
          {tabs}
          {renderCatalogContent(
            variant === "sheet"
              ? "grid-cols-2"
              : "grid-cols-2 xl:grid-cols-3 min-[1800px]:grid-cols-4",
          )}
        </div>
      );
    },
    [activeTab, state, renderCatalogContent],
  );

  if (requiresBranchSelection && !hasBranchSelected) {
    return (
      <ProtectedRoute requiredRoles={["Admin", "Manager", "Cashier"]}>
        <div className="flex h-screen items-center justify-center bg-white">
          <div className="max-w-md rounded-xl border border-blue-200 bg-blue-50 px-6 py-5 text-center shadow-sm">
            <h2 className="text-base font-semibold text-blue-900">
              Cần chọn chi nhánh
            </h2>
            <p className="mt-2 text-sm text-blue-700">
              Tài khoản thu ngân đang được phân quyền nhiều chi nhánh. Vui lòng
              chọn chi nhánh trước khi thao tác đơn hàng.
            </p>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute requiredRoles={["Admin", "Manager", "Cashier"]}>
      <div className="flex h-screen overflow-hidden bg-slate-100/70 xl:p-2.5">
        <div className="flex h-full w-full min-w-0 overflow-hidden bg-white xl:rounded-xl xl:border xl:border-slate-200/80 xl:shadow-sm">
          {/* Left Panel - Order Management */}
          <div className="min-w-0 w-full bg-white border-r border-gray-200 flex flex-col lg:w-[56%] xl:w-[57%] 2xl:w-[58%]">
            {/* Header - Fixed */}
            <div className="flex-shrink-0 border-b border-gray-200 bg-white shadow-sm">
              {/* Title and Actions in one line */}
              <div className="flex items-center justify-between gap-2 p-2 lg:p-2.5">
                <h1 className="text-sm lg:text-base font-bold text-gray-800 flex items-center gap-1.5">
                  <ShoppingCart className="w-4 h-4 text-blue-600" />
                  Bán hàng (POS)
                </h1>
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    onClick={() => {
                      resetForNewCustomerFlow();
                      setCustomerModalMode("create");
                      setIsCustomerInfoModalOpen(true);
                      setIsWalkInCustomer(true);
                      setWalkInGender(Gender.Other);
                      setSelectedCustomer(null);
                      setShowCustomerSearchDropdown(false);
                    }}
                    className="bg-blue-600 hover:bg-blue-700 text-white text-xs px-2 h-7 lg:h-8 shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5 lg:mr-1" />
                    <span className="hidden lg:inline text-sm">Tạo đơn hàng</span>
                    <span className="lg:hidden">Tạo đơn</span>
                  </Button>
                  <PendingOrdersDropdown
                    onOrderSelect={handlePendingOrderSelect}
                    selectedOrderId={resolveActiveOrderId()}
                    onOrdersCancelled={(orderIds) => {
                      const activeOrderId = resolveActiveOrderId();
                      if (
                        Number.isFinite(activeOrderId) &&
                        activeOrderId > 0 &&
                        orderIds.includes(activeOrderId)
                      ) {
                        resetAfterPayment();
                      }
                    }}
                  />
                  <Button
                    size="sm"
                    onClick={() => setIsCatalogOpen(true)}
                    className="lg:hidden bg-white border border-blue-200 text-blue-600 hover:bg-blue-50 text-xs px-2 h-7 lg:h-8 shadow-sm"
                  >
                    <Package className="w-3.5 h-3.5 lg:mr-1" />
                    <span className="hidden sm:inline text-sm">Chọn dịch vụ</span>
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => router.push("/orders")}
                    className="bg-gradient-to-r from-[#4a90e2] to-[#3f7bc0] hover:bg-blue-700 text-white text-xs px-2 h-7 lg:h-8 shadow-sm"
                  >
                    <Menu className="w-3.5 h-3.5 lg:mr-1" />
                    <span className="hidden lg:inline text-sm">
                      Danh sách đơn hàng
                    </span>
                  </Button>
                </div>
              </div>

              {/* Customer Search - Compact */}
              <div
                ref={customerSearchRef}
                className="relative z-30 px-2 lg:px-2.5 pb-2"
              >
                <Search className="absolute left-4 lg:left-5 top-1/2 transform -translate-y-1/2 text-gray-400 w-3.5 h-3.5" />
                <Input
                  placeholder="Tìm khách hàng theo tên hoặc số điện thoại"
                  value={searchParams.text_search || ""}
                  onChange={(e) => handleCustomerSearch(e.target.value)}
                  onFocus={() => {
                    if (searchParams.text_search)
                      setShowCustomerSearchDropdown(true);
                  }}
                  className="pl-9 text-xs h-8 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                />

                {!!searchParams.text_search && showCustomerSearchDropdown && (
                  <div className="absolute top-full left-2 lg:left-2.5 right-2 lg:right-2.5 z-50 mt-1 max-h-64 overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-xl">
                    {customersData.length > 0 ? (
                      customersData.map((customer) => (
                        <div
                          key={customer.id}
                          className="p-2.5 lg:p-3 hover:bg-blue-50 cursor-pointer border-b border-gray-100 last:border-b-0 transition-colors"
                          onClick={() => handleSelectCustomer(customer)}
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center flex-shrink-0 shadow-sm">
                              <span className="text-white text-sm font-semibold">
                                {customer.name.charAt(0).toUpperCase()}
                              </span>
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="font-semibold text-gray-800 text-sm truncate">
                                {customer.name}
                              </div>
                              <div className="text-xs text-gray-600">
                                {customer.phone} • {customer.code}
                              </div>
                              <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                                <span className="text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-full">
                                  {getCustomerBranchLabel(customer)}
                                </span>
                                <span className="text-xs text-blue-600 font-medium">
                                  {customer.tier}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="p-4 text-center text-gray-500 text-sm">
                        Không tìm thấy khách hàng
                      </div>
                    )}
                    <div
                      className="sticky bottom-0 bg-gradient-to-r from-blue-50 to-indigo-50 p-3 hover:from-blue-100 hover:to-indigo-100 cursor-pointer border-t border-gray-200 flex items-center justify-center text-blue-600 font-medium transition-colors"
                      onClick={() => {
                        setShowCustomerFormModal(true);
                        setShowCustomerSearchDropdown(false);
                      }}
                    >
                      <Plus className="w-4 h-4 mr-1.5" />
                      <span className="text-sm">Thêm khách hàng mới</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Statistics & Debt/Revenue Summary - Minimal */}
              <div className="px-2 lg:px-2.5 py-1.5 border-t border-gray-100 bg-gray-50/50">
                <div className="flex items-center justify-between gap-2 text-[12px]">
                  {/* Left side - Order stats in compact format */}
                  <div className="flex items-center gap-2 lg:gap-3">
                    <div className="flex items-center gap-1">
                      <span className="text-gray-500">Tổng đơn:</span>
                      <span className="font-bold text-blue-600">
                        {orderStats.total_orders}
                      </span>
                    </div>
                    <div className="w-px h-3 bg-gray-300" />
                    <div className="flex items-center gap-1">
                      <span className="text-gray-500">Hoàn thành:</span>
                      <span className="font-bold text-green-600">
                        {orderStats.completed_orders}
                      </span>
                    </div>
                    <div className="w-px h-3 bg-gray-300" />
                    <div className="flex items-center gap-1">
                      <span className="text-gray-500">Đang thực hiện:</span>
                      <span className="font-bold text-orange-600">
                        {orderStats.processing_orders}
                      </span>
                    </div>
                    <div className="w-px h-3 bg-gray-300" />
                    <div className="flex items-center gap-1">
                      <span className="text-gray-500">Đã huỷ:</span>
                      <span className="font-bold text-red-600">
                        {orderStats.cancelled_orders}
                      </span>
                    </div>
                  </div>

                  {/* Right side - Revenue and Debt */}
                  <div className="flex items-center gap-2">
                    <div className="px-2 py-0.5 bg-green-50 border border-green-200 rounded">
                      <span className="text-green-700 font-semibold">
                        Tổng thu: {formatCurrencyVND(orderStats.revenue)}
                      </span>
                    </div>
                    <div className="px-2 py-0.5 bg-red-50 border border-red-200 rounded">
                      <span className="text-red-700 font-semibold">
                        Tổng nợ: {formatCurrencyVND(orderStats.total_debt)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {!state.customer.id ? (
              /* Empty State - No Customer Selected */
              <div className="flex-1 flex items-center justify-center p-4">
                <div className="text-center max-w-sm">
                  <div className="w-20 h-20 lg:w-24 lg:h-24 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
                    <UserPlus className="w-10 h-10 lg:w-12 lg:h-12 text-blue-600" />
                  </div>
                  <h3 className="text-base lg:text-lg font-bold text-gray-800 mb-2">
                    Chưa chọn khách hàng
                  </h3>
                  <p className="text-sm text-gray-600 mb-1">
                    Tìm kiếm khách hàng để bắt đầu tạo đơn hàng
                  </p>
                  <div className="text-xs text-gray-500">
                    Nhập tên, số điện thoại hoặc mã khách hàng vào ô tìm kiếm
                  </div>
                </div>
              </div>
            ) : (
              <OrderListing
                onEditCustomer={() => setIsEditCustomerInfoModalOpen(true)}
                onResetOrder={resetAfterPayment}
                onEditItem={openEditItemModal}
                activeOrderId={resolveActiveOrderId()}
                serviceCardModalSignal={serviceCardModalSignal}
                serviceCardModalPreset={serviceCardModalPreset}
                onResetServiceCardPreset={() => setServiceCardModalPreset(null)}
              />
            )}

            {/* Payment Summary & Buttons - Fixed at bottom - Only show when customer is selected */}
            {shouldShowCheckoutBar && (
              <div className="flex-shrink-0 bg-white border-t-2 border-gray-200 shadow-lg">
                {/* Summary Preview - Tạm Tính */}
                <div className="p-2.5 lg:p-3 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50">
                  <div className="w-full space-y-1.5 text-sm">
                    {(() => {
                      const subtotal = state.order.subtotal || 0;
                      const lineDiscountTotal = state.order.line_discount_total || 0;
                      const subtotalAfterLineDiscount = Math.max(
                        0,
                        subtotal - lineDiscountTotal,
                      );
                      const grandTotal = previewGrandTotal;
                      const shouldShowSubtotal =
                        subtotalAfterLineDiscount !== grandTotal;

                      return (
                        <>
                          <div className="flex items-center justify-between px-1">
                            <span className="text-gray-700 font-medium flex items-center gap-1.5">
                              <Calculator className="w-4 h-4 text-blue-600" />
                              Tạm tính
                            </span>
                            <span className="font-bold text-lg text-blue-700">
                              {formatCurrencyVND(grandTotal)}
                            </span>
                          </div>
                          {shouldShowSubtotal && (
                            <div className="flex items-center justify-between px-1 text-xs">
                              <span className="text-gray-600">Thành tiền:</span>
                              <span className="text-gray-800 font-semibold">
                                {formatCurrencyVND(subtotalAfterLineDiscount)}
                              </span>
                            </div>
                          )}
                        </>
                      );
                    })()}
                    {previewOrderDiscountTotal > 0 && (
                      <div className="flex items-center justify-between px-1 text-xs">
                        <span className="text-gray-600">Giảm giá đơn:</span>
                        <span className="text-red-600 font-semibold">
                          -{formatCurrencyVND(previewOrderDiscountTotal)}
                        </span>
                      </div>
                    )}
                    {previewCouponDiscountTotal > 0 && (
                      <div className="flex items-center justify-between px-1 text-xs">
                        <span className="text-gray-600">Coupon:</span>
                        <span className="text-red-600 font-semibold">
                          -{formatCurrencyVND(previewCouponDiscountTotal)}
                        </span>
                      </div>
                    )}
                    {previewTaxTotal > 0 && (
                      <div className="flex items-center justify-between px-1 text-xs">
                        <span className="text-gray-600">Thuế:</span>
                        <span className="text-gray-800 font-semibold">
                          +{formatCurrencyVND(previewTaxTotal)}
                        </span>
                      </div>
                    )}
                    {previewFeeTotal > 0 && (
                      <div className="flex items-center justify-between px-1 text-xs">
                        <span className="text-gray-600">Phí:</span>
                        <span className="text-gray-800 font-semibold">
                          +{formatCurrencyVND(previewFeeTotal)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Action Buttons - Always visible */}
                <div className="p-2.5 lg:p-3">
                  <div className="flex w-full flex-wrap justify-start gap-2">
                    <Button
                      size="sm"
                      className="bg-red-500 hover:bg-red-600 text-white text-sm font-semibold h-9 lg:h-10 shadow-sm px-4 min-w-[80px]"
                      onClick={() => setCancelOrderModal(true)}
                    >
                      <Package className="w-4 h-4 lg:mr-1.5" />
                      <span className="hidden lg:inline">Hủy</span>
                    </Button>

                    <Button
                      size="sm"
                      className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white text-sm font-semibold h-9 lg:h-10 shadow-sm px-4 min-w-[80px]"
                      onClick={handlePaymentClick}
                    >
                      <CreditCard className="w-4 h-4 lg:mr-1.5" />
                      <span className="hidden lg:inline">Thanh toán</span>
                      <span className="lg:hidden">T.Toán</span>
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Panel - Products/Services/Cards */}
          <div className="hidden flex-col bg-gray-50 lg:flex lg:w-[44%] xl:w-[43%] 2xl:w-[42%]">
            {renderCatalogPanel("desktop")}
          </div>
        </div>

        {isCustomerInfoModalOpen && (
          <CustomerInfoModal
            isOpen={isCustomerInfoModalOpen}
            onClose={() => setIsCustomerInfoModalOpen(false)}
            customer={selectedCustomer as any}
            onEditCustomer={() => {
              setIsCustomerInfoModalOpen(false);
              setIsEditCustomerInfoModalOpen(true);
            }}
            onCreateOrder={(options) =>
              handleCreateOrder(undefined, options).then(() => undefined)
            }
            allowGuest
            defaultGender={walkInGender}
            defaultIsWalkIn={isWalkInCustomer && customerModalMode === "create"}
          />
        )}

        {isEditCustomerInfoModalOpen && (
          <EditCustomerInfoModal
            isOpen={isEditCustomerInfoModalOpen}
            onClose={() => setIsEditCustomerInfoModalOpen(false)}
            customer={selectedCustomer as any}
            onSave={(data) => {
              // Handle save logic here
              console.log("Saved data:", data);
              setIsEditCustomerInfoModalOpen(false);
            }}
          />
        )}

        {showCustomerFormModal && (
          <CustomerFormModal
            onClose={() => setShowCustomerFormModal(false)}
            showToast={(msg) => toast.success(msg)}
          />
        )}

        <CancelOrderModal
          isOpen={cancelOrderModal}
          onClose={() => setCancelOrderModal(false)}
          orderNumber={state.order.code}
          onConfirm={async () => {
            if (!activeCashierOrderId) {
              toast.error("Không tìm thấy đơn hàng để hủy.");
              return false;
            }
            try {
              await cancelOrder();
              resetAfterPayment();
              return true;
            } catch {
              return false;
            }
          }}
        />

        <OrderItemEditModal
          open={!!pendingAddItem}
          onOpenChange={(open) => (!open ? closeAddQuantityModal() : null)}
          item={pendingModalItem}
          onSave={confirmAddQuantity}
          mode="add"
        />

        <OrderItemEditModal
          open={!!pendingVoucherUsage}
          onOpenChange={(open) => (!open ? setPendingVoucherUsage(null) : null)}
          item={pendingVoucherUsage?.item ?? null}
          onSave={confirmAddVoucherUsage}
          mode="add"
        />

        <OrderItemEditModal
          open={!!editItem}
          onOpenChange={(open) => (!open ? closeEditItemModal() : null)}
          item={editItem}
          onSave={confirmEditItemUpdate}
          onRemove={handleRemoveEditItem}
        />

        <ServiceCardSelectionModal
          isOpen={showServiceCardModal}
          onClose={() => setShowServiceCardModal(false)}
          onSave={handleServiceCardSelect}
        />

        <AlertDialog
          open={!!moneyCardDialog}
          onOpenChange={(open) => {
            if (!open) {
              setMoneyCardDialog(null);
            }
          }}
        >
          <AlertDialogContent className="sm:max-w-md">
            <AlertDialogHeader>
              <AlertDialogTitle>
                {moneyCardDialog?.mode === "confirm-reset"
                  ? "Dùng thẻ tiền sẽ reset giảm giá"
                  : "Không thể dùng thẻ tiền"}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {moneyCardDialog?.message}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel
                className="border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
              >
                {moneyCardDialog?.mode === "confirm-reset" ? "Giữ nguyên" : "Đóng"}
              </AlertDialogCancel>
              <AlertDialogAction
                className="bg-blue-600 text-white hover:bg-blue-700"
                onClick={() => {
                  if (moneyCardDialog?.mode === "confirm-reset") {
                    resetDiscountsForMoneyCardUsage();
                    setShowServiceCardModal(true);
                  }
                  setMoneyCardDialog(null);
                }}
              >
                {moneyCardDialog?.mode === "confirm-reset"
                  ? "Xóa giảm giá và tiếp tục"
                  : "Đã hiểu"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {showPaymentModal && (
          <OrderPaymentModal
            isOpen={showPaymentModal}
            onClose={() => setShowPaymentModal(false)}
            branchId={selectedBranchId ?? undefined}
            onOpenDiscount={() => setShowDiscountModal(true)}
            onOpenMoneyCard={openServiceCardModal}
            pendingOrderDiscount={pendingOrderDiscount}
            onComplete={handlePaymentComplete}
            isLoading={isUpdatePending || isCreatePending}
          />
        )}

        <PurchasedCardsInfoModal
          isOpen={showPurchasedCardsModal}
          onClose={() => {
            setShowPurchasedCardsModal(false);
            setPurchasedCardsSnapshot([]);
          }}
          purchasedCards={purchasedCardsSnapshot}
        />

        <VoucherSelectionModal
          isOpen={showVoucherModal}
          onClose={() => setShowVoucherModal(false)}
          onApplyVoucher={handleVoucherApply}
        />

        {showPromotionModal && (
          <PromotionCodeSelectionModal
            isOpen={showPromotionModal}
            onClose={() => setShowPromotionModal(false)}
            onApply={handlePromotionApply}
          />
        )}

        <OrderDiscountModal
          isOpen={showDiscountModal}
          onClose={() => setShowDiscountModal(false)}
          totalAmount={Math.max(
            0,
            (state.order.subtotal || 0) -
            (state.order.line_discount_total || 0),
          )}
          currentDiscountAmount={
            pendingOrderDiscount?.amount ?? state.order.order_discount_total ?? 0
          }
          currentDiscountPercent={
            pendingOrderDiscount?.percent ?? state.order.order_discount_rate ?? 0
          }
          onApplyDiscount={handleDiscountApply}
        />

        <Sheet open={isCatalogOpen} onOpenChange={setIsCatalogOpen}>
          <SheetContent side="bottom" className="h-[85vh] w-full p-0">
            <SheetHeader className="px-4 py-3 border-b border-gray-200 bg-white">
              <SheetTitle className="text-sm font-semibold text-gray-800">
                Chọn dịch vụ/sản phẩm/thẻ
              </SheetTitle>
            </SheetHeader>
            <div className="flex-1 min-h-0">{renderCatalogPanel("sheet")}</div>
          </SheetContent>
        </Sheet>
      </div>
    </ProtectedRoute>
  );
}
