"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  X,
  CreditCard,
  Banknote,
  Building2,
  Wallet,
  Plus,
  Trash2,
  Tag,
  Gift,
  Percent,
} from "lucide-react";
import { DebtStatus, OrderItemType, PaymentMethod } from "@/lib/types/enum";
import { formatCurrencyVND } from "@/lib/utils/currency";
import {
  calculateCashChange,
  isCashPaymentMethod,
} from "@/lib/utils/payment";
import { NumberInput } from "../ui/number-input";
import { useOrderForm } from "@/contexts/order-form-context";
import {
  CardType,
  getComboItemName,
  getComboItemRefId,
  getComboItemRemainingQuantity,
  getComboItemTotalQuantity,
  getVoucherInitialUses,
  getVoucherRemainingUses,
  normalizeComboItems,
} from "@/lib/types/voucher";
import { useGetUsableCoupons } from "@/queries/promotion";
import { useGetBranchDetail } from "@/queries/branches";
import { AUTH_STORAGE_KEYS } from "@/lib/auth/utils";
import type { IUsableCoupon, IPromotionCondition } from "@/lib/api/promotion";
import { CouponSelectionModal, type CouponEligibilityEntry } from "./coupon-selection-modal";
import { toast } from "sonner";

type AdditionalPayment = {
  method: PaymentMethod;
  amount: number;
  ref_code?: string;
  receiver_branch_id?: number;
  receiver_branch_bank_account_id?: number;
  receiver_bank_name?: string;
  receiver_account_number?: string;
  receiver_account_name?: string;
  transfer_at?: string;
};

interface OrderPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  branchId?: number;
  onOpenPromotion?: () => void;
  onOpenDiscount?: () => void;
  onOpenMoneyCard?: () => void;
  pendingOrderDiscount?: {
    amount: number;
    percent: number;
  } | null;
  onComplete: (payload: {
    method: PaymentMethod;
    refCode: string;
    note?: string;
    paidTotal: number;
    paymentInfo?: Partial<AdditionalPayment>;
    additionalPayments?: AdditionalPayment[];
  }) => void;
  isLoading?: boolean;
}

export function OrderPaymentModal({
  isOpen,
  onClose,
  branchId,
  onOpenDiscount,
  onOpenMoneyCard,
  pendingOrderDiscount,
  onComplete,
  isLoading,
}: OrderPaymentModalProps) {
  const { state, orderPatch } = useOrderForm();
  const [selectedPaymentMethod, setSelectedPaymentMethod] =
    useState<PaymentMethod>(state.payments.method || PaymentMethod.Cash);
  const [notes, setNotes] = useState<string>(state.payments.note || "");
  const [additionalPayments, setAdditionalPayments] = useState<
    AdditionalPayment[]
  >(state.payments.additional_payments || []);
  const [paidAmount, setPaidAmount] = useState<number>(
    state.order.paid_total || 0,
  );
  const [couponCode, setCouponCode] = useState<string>("");
  const [mainRefCode, setMainRefCode] = useState<string>(
    state.payments.ref_code || "",
  );
  const [mainReceiverAccountId, setMainReceiverAccountId] = useState<
    number | undefined
  >(state.payments.receiver_branch_bank_account_id);
  const [showCouponModal, setShowCouponModal] = useState(false);
  const [selectedCouponEntry, setSelectedCouponEntry] = useState<{
    coupon: IUsableCoupon;
    isEligible: boolean;
    neededAmount: number;
    discountType?: number;
    discountValue?: number;
    minRequired: number;
    sortedConditions: IPromotionCondition[];
    appliedCondition: IPromotionCondition | null;
    appliedDiscountAmount: number;
  } | null>(null);
  const requiresReceiverAccount = (method?: PaymentMethod) =>
    method === PaymentMethod.BankTransfer ||
    method === PaymentMethod.CreditCard;
  const accountId = useMemo(() => {
    if (typeof window === "undefined") return undefined;
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEYS.ACCOUNT_ID);
    const parsed = raw ? Number(raw) : Number.NaN;
    return Number.isFinite(parsed) ? parsed : undefined;
  }, []);
  const receiverBranchId = state.branch_id || branchId || undefined;
  const shouldLoadReceiverAccounts =
    isOpen &&
    Boolean(receiverBranchId) &&
    (requiresReceiverAccount(selectedPaymentMethod) ||
      (selectedPaymentMethod === PaymentMethod.Multiple &&
        additionalPayments.some((payment) =>
          requiresReceiverAccount(payment.method),
        )));
  const { data: receiverBranchDetail } = useGetBranchDetail(
    receiverBranchId || 0,
    {
      enabled: shouldLoadReceiverAccounts,
    },
  );
  const receiverAccountOptions = useMemo(
    () =>
      (receiverBranchDetail?.bank_accounts ?? []).map((account) => ({
        id: account.id,
        receiver_bank_name: account.bank_name,
        receiver_account_number: account.account_number,
        receiver_account_name: account.account_name,
        is_default: account.is_default,
      })),
    [receiverBranchDetail],
  );
  const selectedMainBankAccount = useMemo(
    () =>
      receiverAccountOptions.find((entry) => entry.id === mainReceiverAccountId) ||
      receiverAccountOptions.find((entry) => entry.is_default) ||
      receiverAccountOptions[0],
    [mainReceiverAccountId, receiverAccountOptions],
  );

  const hasMoneyCard =
    state.voucher_infor.money.length > 0 ||
    (state.order.money_card_reduce || 0) > 0;
  const lineDiscountTotal = state.order.line_discount_total || 0;
  const orderDiscountTotal =
    (pendingOrderDiscount?.amount ?? state.order.order_discount_total) || 0;
  const orderDiscountRate =
    (pendingOrderDiscount?.percent ?? state.order.order_discount_rate) || 0;
  const totalDisplayedDiscount = orderDiscountTotal;
  const hasOrderDiscount = orderDiscountTotal > 0;

  const moneyCardCodes = useMemo(() => {
    const vouchers = Array.isArray(state.voucher) ? state.voucher : [];
    return state.voucher_infor.money
      .map((entry) => {
        if (entry.voucher_code) return entry.voucher_code;
        const match = vouchers.find(
          (voucher) =>
            voucher.customer_voucher_id === entry.customer_voucher_id ||
            voucher.detail?.id === entry.customer_voucher_id ||
            voucher.voucher_id === entry.voucher_id,
        );
        return match?.detail?.code;
      })
      .filter(Boolean);
  }, [state.voucher, state.voucher_infor.money]);

  const serviceCardsUsed = useMemo(() => {
    const vouchers = Array.isArray(state.voucher) ? state.voucher : [];
    const entries = [
      ...state.voucher_infor.times.map((entry) => ({
        ...entry,
        type: CardType.ByUsageCount,
      })),
      ...state.voucher_infor.combo.map((entry) => ({
        ...entry,
        type: CardType.Combo,
      })),
    ];
    return entries
      .map((entry) => {
        const match = vouchers.find(
          (voucher) =>
            voucher.customer_voucher_id === entry.customer_voucher_id ||
            voucher.detail?.id === entry.customer_voucher_id ||
            voucher.voucher_id === entry.voucher_id,
        );
        const comboServices =
          entry.type === CardType.Combo
            ? normalizeComboItems(
                match?.detail?.combo_items,
                match?.detail?.services,
              )
            : [];
        const usageItems = Array.isArray((entry as any).usage_items)
          ? (entry as any).usage_items
          : [];
        const selectedUses = Math.max(
          0,
          usageItems.reduce(
            (sum: number, usageItem: any) => sum + Number(usageItem?.qty || 0),
            0,
          ) || (entry.type === CardType.ByUsageCount ? 1 : 0),
        );
        const remainingUses = getVoucherRemainingUses(match?.detail ?? {});
        const selectedUsageMap = new Map<number, number>();
        const selectedServices = usageItems.map((usageItem: any) => {
          const serviceId = Number(usageItem?.service_id ?? 0);
          const matchedService = comboServices.find(
            (service) => getComboItemRefId(service) === serviceId,
          );
          const matchedServiceName = matchedService
            ? getComboItemName(matchedService)
            : undefined;
          const selectedQty = Number(usageItem?.qty || 0);
          if (serviceId > 0) {
            selectedUsageMap.set(
              serviceId,
              (selectedUsageMap.get(serviceId) || 0) + selectedQty,
            );
          }
          const totalQty = matchedService
            ? getComboItemTotalQuantity(matchedService)
            : selectedQty;
          const staffNames = Array.isArray(usageItem?.service_employee_names)
            ? usageItem.service_employee_names.filter(Boolean)
            : [];
          return {
            serviceId,
            serviceName:
              matchedServiceName ||
              usageItem?.service_name ||
              `Dịch vụ #${serviceId || "-"}`,
            selectedQty,
            totalQty,
            staffLabel: staffNames.join(", "),
          };
        });
        const remainingServices = comboServices.map((service) => {
          const serviceId = getComboItemRefId(service);
          const selectedQty = selectedUsageMap.get(serviceId) || 0;
          const totalQty = getComboItemTotalQuantity(service);
          const remainingQty = Math.max(
            0,
            getComboItemRemainingQuantity(service) - selectedQty,
          );
          return {
            serviceId,
            serviceName: getComboItemName(service),
            remainingQty,
            totalQty,
          };
        });
        return {
          voucher_name:
            entry.voucher_name ??
            match?.detail?.voucher_name ??
            match?.detail?.code ??
            "Thẻ dịch vụ",
          code: entry.voucher_code ?? match?.detail?.code,
          type: entry.type,
          selected_uses: selectedUses,
          remaining_uses: match?.detail?.remaining_uses ?? null,
          initial_uses:
            match?.detail?.initial_uses ??
            match?.detail?.number_uses ??
            match?.detail?.usage_count ??
            null,
          remaining_uses_after_payment:
            entry.type === CardType.ByUsageCount
              ? Math.max(0, remainingUses - selectedUses)
              : null,
          selectedServices,
          remainingServices,
        };
      })
      .filter(Boolean);
  }, [state.voucher, state.voucher_infor.combo, state.voucher_infor.times]);

  const getItemTypeLabel = (type: OrderItemType) => {
    switch (type) {
      case OrderItemType.ServiceSession:
        return "Dịch vụ";
      case OrderItemType.Product:
        return "Sản phẩm";
      case OrderItemType.Voucher:
        return "Thẻ";
      default:
        return "Hạng mục";
    }
  };

  const paymentMethods = [
    {
      id: PaymentMethod.Cash,
      name: "Tiền mặt",
      icon: Banknote,
    },
    {
      id: PaymentMethod.CreditCard,
      name: "Quẹt thẻ",
      icon: CreditCard,
    },
    {
      id: PaymentMethod.BankTransfer,
      name: "Chuyển khoản",
      icon: Building2,
    },
    {
      id: PaymentMethod.Multiple,
      name: "Nhiều hình thức",
      icon: Wallet,
    },
  ];

  const selectablePaymentMethods = paymentMethods.filter(
    (method) => method.id !== PaymentMethod.Multiple,
  );
  const amountDue = Math.max(
    (() => {
      const subtotal = state.order.subtotal || 0;
      const coupon = state.order.coupon_discount_total || 0;
      const tax = state.order.tax_total || 0;
      const fee = state.order.fee_total || 0;
      const baseAfterLine = subtotal - lineDiscountTotal;
      const afterOrderDiscount = Math.max(
        0,
        baseAfterLine - orderDiscountTotal,
      );
      const afterCoupon = Math.max(0, afterOrderDiscount - coupon);
      const grandWithPending = Math.max(0, afterCoupon + tax + fee);
      return grandWithPending;
    })() - (state.order.money_card_reduce || 0),
    0,
  );

  const suggestedAmounts = !!amountDue
    ? [
        amountDue,
        Math.ceil(amountDue / 1000) * 1000 + 1000,
        Math.ceil(amountDue / 10000) * 10000 + 10000,
        Math.ceil(amountDue / 100000) * 100000 + 100000,
      ]
    : [];

  const additionalPaymentsTotal = useMemo(
    () =>
      additionalPayments.reduce(
        (sum, payment) => sum + (payment.amount || 0),
        0,
      ),
    [additionalPayments],
  );

  const paidTotal =
    selectedPaymentMethod === PaymentMethod.Multiple
      ? additionalPaymentsTotal
      : paidAmount;
  const cashPaidTotal =
    selectedPaymentMethod === PaymentMethod.Multiple
      ? additionalPayments.reduce(
          (sum, payment) =>
            sum +
            (isCashPaymentMethod(payment.method) ? payment.amount || 0 : 0),
          0,
        )
      : isCashPaymentMethod(selectedPaymentMethod)
        ? paidAmount
        : 0;
  const nonCashPaidTotal =
    selectedPaymentMethod === PaymentMethod.Multiple
      ? additionalPayments.reduce(
          (sum, payment) =>
            sum +
            (!isCashPaymentMethod(payment.method) ? payment.amount || 0 : 0),
          0,
        )
      : isCashPaymentMethod(selectedPaymentMethod)
        ? 0
        : paidAmount;

  const remainingBalance =
    selectedPaymentMethod === PaymentMethod.Multiple
      ? Math.max(amountDue - additionalPaymentsTotal, 0)
      : Math.max(amountDue - paidAmount, 0);
  const changeAmount = calculateCashChange({
    amountDue,
    cashPaid: cashPaidTotal,
    nonCashPaid: nonCashPaidTotal,
  });
  const itemSubtotal = state.order.subtotal || 0;
  const couponDiscountTotal = state.order.coupon_discount_total || 0;
  const grandTotal = Math.max(
    0,
    (state.order.subtotal || 0) -
      lineDiscountTotal -
      orderDiscountTotal -
      (state.order.coupon_discount_total || 0) +
      (state.order.tax_total || 0) +
      (state.order.fee_total || 0),
  );
  // Tổng tạm chỉ trừ giảm theo dòng; các giảm khác sẽ hiển thị riêng
  const lineTotalAfterDiscounts = Math.max(
    0,
    (state.order.subtotal || 0) - (state.order.line_discount_total || 0),
  );
  const itemCount = state.items.length;
  const couponBaseAmount = Math.max(0, lineTotalAfterDiscounts - orderDiscountTotal);

  const normalizeAmount = (value: number | string | null | undefined) => {
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string") {
      const sanitized = value.replace(/[^\d]/g, "");
      const parsed = Number.parseInt(sanitized, 10);
      return Number.isFinite(parsed) ? parsed : 0;
    }
    return 0;
  };

  const normalizePromotionConditions = (
    conditions: IPromotionCondition[] | undefined,
  ) =>
    (conditions ?? []).map((condition) => ({
      ...condition,
      from_price: normalizeAmount(condition.from_price),
      value: normalizeAmount(condition.value),
    }));

  const { data: usableCouponsResponse } = useGetUsableCoupons(
    {
      customer_id: state.customer.id || undefined,
      branch_id: receiverBranchId,
      account_id: accountId,
      page_index: 1,
      page_size: 50,
    },
    {
      enabled: isOpen && !!state.customer.id,
    },
  );
  const usableCoupons = usableCouponsResponse?.items ?? [];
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
  const eligibleCoupons = couponEligibility.filter((entry) => entry.isEligible);
  const ineligibleCoupons = couponEligibility.filter((entry) => !entry.isEligible);

  const formatDiscount = (discountType?: number, discountValue?: number) => {
    if (typeof discountValue !== "number") return "Chưa rõ mức giảm";
    if (discountType === 1) return `${discountValue}%`;
    return formatCurrencyVND(discountValue);
  };

  const wasOpen = useRef(false);
  useEffect(() => {
    if (isOpen && !wasOpen.current) {
      const defaultMethod = hasMoneyCard
        ? PaymentMethod.Multiple
        : state.payments.method || PaymentMethod.Cash;
      setSelectedPaymentMethod(defaultMethod);
      setNotes(state.payments.note || "");
      setAdditionalPayments(state.payments.additional_payments || []);
      setPaidAmount(state.order.paid_total || 0);
      setMainRefCode(state.payments.ref_code || "");
      setMainReceiverAccountId(state.payments.receiver_branch_bank_account_id);
      setCouponCode(state.order.coupon_code || "");
      setSelectedCouponEntry(null);
      setShowCouponModal(false);
    }
    wasOpen.current = isOpen;
  }, [
    isOpen,
    hasMoneyCard,
    state.payments.method,
    state.payments.note,
    state.payments.additional_payments,
    state.payments.receiver_branch_bank_account_id,
    state.payments.ref_code,
    state.order.coupon_code,
    state.order.paid_total,
  ]);

  useEffect(() => {
    if (!isOpen) return;
    if (!requiresReceiverAccount(selectedPaymentMethod)) return;
    if (mainReceiverAccountId) return;
    const fallback =
      receiverAccountOptions.find((entry) => entry.is_default) ||
      receiverAccountOptions[0];
    if (fallback?.id) {
      setMainReceiverAccountId(fallback.id);
    }
  }, [
    isOpen,
    mainReceiverAccountId,
    receiverAccountOptions,
    selectedPaymentMethod,
  ]);

  useEffect(() => {
    if (!isOpen) return;
    if (!state.order.coupon_code) {
      setSelectedCouponEntry(null);
      return;
    }
    const match = couponEligibility.find(
      (entry) =>
        entry.coupon.code?.toUpperCase() ===
        state.order.coupon_code?.toUpperCase(),
    );
    if (match) {
      setSelectedCouponEntry(match);
    }
  }, [couponEligibility, isOpen, state.order.coupon_code]);

  useEffect(() => {
    if (hasMoneyCard && selectedPaymentMethod !== PaymentMethod.Multiple) {
      setSelectedPaymentMethod(PaymentMethod.Multiple);
    }
  }, [hasMoneyCard, selectedPaymentMethod]);

  if (!isOpen) return null;

  const handleComplete = () => {
    const refCode = mainRefCode || state.order.code || "string";
    const paymentInfo =
      requiresReceiverAccount(selectedPaymentMethod)
        ? {
            receiver_branch_id: receiverBranchId,
            receiver_branch_bank_account_id: selectedMainBankAccount?.id,
            receiver_bank_name: selectedMainBankAccount?.receiver_bank_name,
            receiver_account_number:
              selectedMainBankAccount?.receiver_account_number,
            receiver_account_name: selectedMainBankAccount?.receiver_account_name,
            transfer_at: new Date().toISOString(),
          }
        : undefined;

    const normalizedAdditionalPayments =
      selectedPaymentMethod === PaymentMethod.Multiple
        ? additionalPayments.map((payment) => {
            if (!requiresReceiverAccount(payment.method)) {
              return {
                method: payment.method,
                amount: payment.amount || 0,
                ref_code: payment.ref_code || "",
              };
            }
            const selectedAccount =
              receiverAccountOptions.find(
                (entry) =>
                  entry.id === payment.receiver_branch_bank_account_id,
              ) || receiverAccountOptions.find((entry) => entry.is_default) ||
              receiverAccountOptions[0];
            return {
              ...payment,
              receiver_branch_id: payment.receiver_branch_id || receiverBranchId,
              receiver_branch_bank_account_id:
                payment.receiver_branch_bank_account_id || selectedAccount?.id,
              receiver_bank_name:
                payment.receiver_bank_name || selectedAccount?.receiver_bank_name,
              receiver_account_number:
                payment.receiver_account_number ||
                selectedAccount?.receiver_account_number,
              receiver_account_name:
                payment.receiver_account_name ||
                selectedAccount?.receiver_account_name,
              transfer_at: payment.transfer_at || new Date().toISOString(),
            };
          })
        : undefined;
    if (
      requiresReceiverAccount(selectedPaymentMethod) &&
      (!paymentInfo?.receiver_branch_bank_account_id ||
        !paymentInfo?.receiver_bank_name ||
        !paymentInfo?.receiver_account_number ||
        !paymentInfo?.receiver_account_name)
    ) {
      toast.error(
        "Vui lòng chọn tài khoản nhận hợp lệ cho thanh toán chuyển khoản/quẹt thẻ.",
      );
      return;
    }
    if (
      selectedPaymentMethod === PaymentMethod.Multiple &&
      (normalizedAdditionalPayments || []).some(
        (payment) =>
          requiresReceiverAccount(payment.method) &&
          (!payment.receiver_branch_bank_account_id ||
            !payment.receiver_bank_name ||
            !payment.receiver_account_number ||
            !payment.receiver_account_name),
      )
    ) {
      toast.error(
        "Có dòng chuyển khoản/quẹt thẻ chưa đủ thông tin tài khoản nhận.",
      );
      return;
    }

    onComplete({
      method: selectedPaymentMethod,
      refCode,
      note: notes?.trim() ? notes : undefined,
      paidTotal,
      paymentInfo,
      additionalPayments: normalizedAdditionalPayments,
    });
  };

  const handleAddPayment = () => {
    setAdditionalPayments((prev) => [
      ...prev,
      { method: PaymentMethod.Cash, amount: 0, ref_code: "" },
    ]);
  };

  const handlePaymentUpdate = (
    index: number,
    patch: Partial<AdditionalPayment>,
  ) => {
    setAdditionalPayments((prev) =>
      prev.map((payment, currentIndex) =>
        currentIndex === index ? { ...payment, ...patch } : payment,
      ),
    );
  };

  const handlePaymentRemove = (index: number) => {
    setAdditionalPayments((prev) =>
      prev.filter((_, currentIndex) => currentIndex !== index),
    );
  };

  const selectedCoupon = selectedCouponEntry?.coupon;
  const selectedConditions = selectedCouponEntry?.sortedConditions ?? [];
  const selectedDiscountAmount =
    selectedCouponEntry?.appliedDiscountAmount ?? 0;
  const selectedUpcomingTiers = selectedCouponEntry
    ? selectedConditions.filter(
        (condition) =>
          condition.from_price >
          (selectedCouponEntry.appliedCondition?.from_price ?? 0),
      )
    : [];
  const resolveNextTier = (entry: {
    appliedCondition: IPromotionCondition | null;
    sortedConditions: IPromotionCondition[];
  }) => {
    const currentFrom = entry.appliedCondition?.from_price ?? 0;
    const nextCondition = entry.sortedConditions.find(
      (condition) => condition.from_price > currentFrom,
    );
    const neededAmount = nextCondition
      ? Math.max(nextCondition.from_price - couponBaseAmount, 0)
      : 0;
    return { nextCondition, neededAmount };
  };
  const { nextCondition: selectedNextTier, neededAmount: selectedNextTierAmount } =
    selectedCouponEntry
      ? resolveNextTier(selectedCouponEntry)
      : { nextCondition: null, neededAmount: 0 };

  const handleCouponApply = (entry: CouponEligibilityEntry) => {
    const nextCode = entry.coupon.code?.toUpperCase() ?? "";
    setCouponCode(nextCode);
    setSelectedCouponEntry(entry);
    orderPatch({
      coupon_code: nextCode,
      coupon_discount_total: entry.appliedDiscountAmount,
    });
    setShowCouponModal(false);
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-40 p-3">
      <div className="bg-white rounded-xl shadow-2xl border border-gray-100/50 w-full max-w-7xl max-h-[97vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-blue-500 to-blue-600 border-b border-blue-700">
          <h2 className="text-lg font-semibold text-white">
            Thanh toán đơn hàng
          </h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-8 w-8 p-0 rounded-full hover:bg-white/20 text-white"
          >
            <X className="w-5 h-5" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto scrollbar-fade">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 p-4">
            <div className="space-y-3">
              <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                <h3 className="text-sm font-semibold text-gray-900 mb-2">
                  Danh sách món ({itemCount} món)
                </h3>
                <div className="space-y-1.5 max-h-[200px] overflow-y-auto pr-1">
                  {state.items.map((item, index) => {
                    const lineTotal = (item.price || 0) * (item.quantity || 0);
                    const discount =
                      typeof item.discountAmount === "number"
                        ? item.discountAmount
                        : typeof item.discountPercent === "number"
                          ? (lineTotal * item.discountPercent) / 100
                          : 0;
                    const finalTotal = Math.max(0, lineTotal - discount);

                    return (
                      <div
                        key={index}
                        className="flex items-start justify-between gap-2 py-1.5 border-b border-gray-200 last:border-0"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {item.name}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 text-xs text-gray-500">
                            <span className="bg-gray-200 px-1.5 py-0.5 rounded">
                              {getItemTypeLabel(item.type)}
                            </span>
                            <span>x{item.quantity}</span>
                            <span className="text-gray-400">•</span>
                            <span>
                              Đơn giá {formatCurrencyVND(item.price || 0)}
                            </span>
                            {discount > 0 && (
                              <>
                                <span className="text-gray-400">•</span>
                                <span className="text-amber-700 font-semibold">
                                  -{formatCurrencyVND(discount)}
                                  {typeof item.discountPercent === "number" &&
                                    typeof item.discountAmount !== "number" &&
                                    ` (${item.discountPercent}%)`}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] font-medium text-gray-500">
                            Thành tiền
                          </p>
                          <p className="text-sm font-semibold text-green-700">
                            {formatCurrencyVND(finalTotal)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-white rounded-lg p-3 border-2 border-gray-200 space-y-2">
                <div className="space-y-1.5 text-sm text-gray-700">
                  {/* <div className="flex items-center justify-between">
                    <span className="text-gray-700 font-medium">Tạm tính</span>
                    <span className="font-semibold text-gray-900">
                      {formatCurrencyVND(itemSubtotal)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-700">Giảm theo dòng</span>
                    <span className="font-semibold text-amber-700">
                      -{formatCurrencyVND(lineDiscountTotal)}
                    </span>
                  </div> */}
                  <div className="flex items-center justify-between pt-1 border-t border-dashed border-gray-200">
                    <span className="text-sm font-bold text-gray-900">
                      Tổng tạm (sau giảm dòng)
                    </span>
                    <span className="text-base font-bold text-green-700">
                      {formatCurrencyVND(lineTotalAfterDiscounts)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between py-1.5">
                  <div className="flex items-center gap-2">
                    <Percent className="w-4 h-4 text-blue-600" />
                    <span className="text-sm font-medium text-gray-700">
                      Giảm giá
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-sm font-semibold ${
                        totalDisplayedDiscount > 0
                          ? "text-blue-600"
                          : "text-gray-400"
                      }`}
                    >
                      {totalDisplayedDiscount > 0
                        ? `-${formatCurrencyVND(totalDisplayedDiscount)}`
                        : "0 ₫"}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant={hasOrderDiscount ? "ghost" : "default"}
                      onClick={() => onOpenDiscount?.()}
                      className={`h-7 px-3 text-xs ${
                        hasOrderDiscount
                          ? "text-blue-600 hover:bg-blue-500"
                          : "bg-blue-600 hover:bg-blue-700 text-white"
                      }`}
                    >
                      {hasOrderDiscount ? "Sửa" : "Áp dụng"}
                    </Button>
                  </div>
                </div>

                <div className="py-1.5 border-t border-gray-200 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Tag className="w-4 h-4 text-purple-600" />
                      <span className="text-sm font-medium text-gray-700">
                        Mã coupon
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowCouponModal(true)}
                      className="h-6 px-2 text-xs text-purple-600 hover:bg-purple-500 font-medium"
                    >
                      Danh sách
                    </Button>
                  </div>
                  <div className="flex gap-1.5">
                    <Input
                      value={couponCode}
                      readOnly
                      placeholder="NHẬP MÃ"
                      className="h-8 text-xs flex-1 font-mono uppercase"
                    />
                    <Button
                      onClick={() => setShowCouponModal(true)}
                      size="sm"
                      className="h-8 px-3 text-xs bg-purple-600 hover:bg-purple-700 text-white"
                    >
                      Chọn
                    </Button>
                  </div>
                  {selectedCoupon ? (
                    <div className="mt-2 rounded-lg border border-purple-100 bg-purple-50 p-2.5 space-y-1.5 text-xs text-purple-900">
                      <div className="font-semibold text-purple-800">
                        {selectedCoupon.promotion_name || "Chương trình khuyến mãi"}
                      </div>
                      <div className="text-[11px] text-purple-700">
                        {selectedConditions.length > 0 ? (
                          <div className="space-y-0.5">
                            {selectedConditions.map((condition, index) => (
                              <div key={`${selectedCoupon.code}-cond-${index}`}>
                                Mốc {formatCurrencyVND(condition.from_price)}:{" "}
                                {condition.type === 1
                                  ? `Giảm ${condition.value}%`
                                  : `Giảm ${formatCurrencyVND(condition.value)}`}
                              </div>
                            ))}
                          </div>
                        ) : (
                          "Chưa có mốc chi tiêu"
                        )}
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-purple-700">
                        <span>Giá được giảm</span>
                        <span className="font-semibold">
                          {formatCurrencyVND(selectedDiscountAmount)}
                          {selectedCouponEntry?.discountType === 1 &&
                            typeof selectedCouponEntry?.discountValue ===
                              "number" &&
                            ` (${selectedCouponEntry.discountValue}%)`}
                        </span>
                      </div>
                      <div className="text-[11px] text-purple-700">
                        {selectedCoupon.note || "Chưa có mô tả chương trình"}
                      </div>
                      {selectedNextTier ? (
                        <div className="text-[11px] text-purple-700">
                          Gợi ý: chi thêm{" "}
                          {formatCurrencyVND(selectedNextTierAmount)} để đạt bậc
                          tiếp theo ({formatCurrencyVND(selectedNextTier.from_price)}).
                        </div>
                      ) : (
                        <div className="text-[11px] text-purple-700">
                          Đã ở bậc khuyến mãi cao nhất.
                        </div>
                      )}
                      {selectedUpcomingTiers.length > 0 && (
                        <div className="text-[11px] text-purple-700 space-y-0.5">
                          <div className="font-medium">Mốc chi tiêu tiếp theo:</div>
                          {selectedUpcomingTiers.slice(0, 3).map((tier, index) => {
                            const neededAmount = Math.max(
                              tier.from_price - couponBaseAmount,
                              0,
                            );
                            return (
                              <div key={`${selectedCoupon.code}-tier-${index}`}>
                                {neededAmount > 0
                                  ? `Cần thêm ${formatCurrencyVND(
                                      neededAmount,
                                    )} để đạt ${formatCurrencyVND(tier.from_price)}`
                                  : `Đã đạt mốc ${formatCurrencyVND(tier.from_price)}`}
                              </div>
                            );
                          })}
                          {selectedUpcomingTiers.length > 3 && (
                            <div>+ {selectedUpcomingTiers.length - 3} mốc khác</div>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-[11px] text-gray-500">
                      Chưa chọn coupon.
                    </div>
                  )}
                  {state.order.coupon_discount_total ? (
                    <div className="text-xs text-purple-700 font-medium">
                      Đã giảm: -
                      {formatCurrencyVND(state.order.coupon_discount_total)}
                    </div>
                  ) : null}
                </div>

                <div className="flex items-center justify-between py-1.5 border-t border-gray-200">
                  <div className="flex items-center gap-2">
                    <Gift className="w-4 h-4 text-green-600" />
                    <span className="text-sm font-medium text-gray-700">
                      Thẻ tiền
                    </span>
                    {hasMoneyCard && moneyCardCodes.length > 0 && (
                      <span className="text-xs text-gray-500 font-mono">
                        ({moneyCardCodes.join(", ")})
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-sm font-semibold ${
                        hasMoneyCard ? "text-green-600" : "text-gray-400"
                      }`}
                    >
                      {hasMoneyCard
                        ? `-${formatCurrencyVND(
                            state.order.money_card_reduce || 0,
                          )}`
                        : "0 ₫"}
                    </span>
                    {hasMoneyCard ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => onOpenMoneyCard?.()}
                        className="h-7 px-3 text-xs text-green-600 hover:bg-green-500 font-medium"
                      >
                        Sửa
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => onOpenMoneyCard?.()}
                        className="h-7 px-3 text-xs bg-green-600 hover:bg-green-700 text-white"
                      >
                        Áp dụng
                      </Button>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between py-1.5 border-t border-gray-200">
                  <span className="text-sm text-gray-600">Khách đưa</span>
                  <span className="text-red-700 text-lg font-semibold">
                    {formatCurrencyVND(paidTotal)}
                  </span>
                </div>

                <div className="border-t-2 border-gray-300 pt-2 mt-2">
                  <div className="flex items-center justify-between">
                    <span className="text-base font-semibold text-gray-900">
                      Cần thanh toán
                    </span>
                    <span className="text-2xl font-bold text-red-600">
                      {formatCurrencyVND(amountDue)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-foreground mb-2">
                  Phương thức thanh toán
                </h3>
                <div className="flex gap-2">
                  {paymentMethods.map((method) => {
                    const IconComponent = method.icon;
                    const isSelected = selectedPaymentMethod === method.id;
                    const isDisabled =
                      hasMoneyCard && method.id !== PaymentMethod.Multiple;

                    return (
                      <button
                        key={method.id}
                        type="button"
                        onClick={() => {
                          if (isDisabled) return;
                          if (
                            method.id === PaymentMethod.Multiple &&
                            additionalPayments.length === 0
                          ) {
                            handleAddPayment();
                          }
                          setSelectedPaymentMethod(method.id);
                        }}
                        disabled={isDisabled}
                        className={`flex-1 rounded-lg border-2 transition-all flex items-center justify-center gap-2 py-2.5 px-2 ${
                          isSelected
                            ? "border-blue-500 bg-blue-50 shadow-sm"
                            : "border-gray-200 bg-white hover:border-blue-300 hover:bg-blue-50/50"
                        } ${
                          isDisabled
                            ? "opacity-40 cursor-not-allowed"
                            : "cursor-pointer"
                        }`}
                      >
                        <IconComponent
                          className={`w-5 h-5 shrink-0 ${
                            isSelected ? "text-blue-600" : "text-gray-600"
                          }`}
                        />
                        <span
                          className={`text-xs font-medium truncate ${
                            isSelected ? "text-blue-700" : "text-gray-700"
                          }`}
                        >
                          {method.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {serviceCardsUsed.length > 0 && (
                <div className="bg-sky-50 border border-sky-200 rounded-lg p-3">
                  <h3 className="text-sm font-semibold text-sky-900 mb-2 flex items-center gap-2">
                    <CreditCard className="w-4 h-4" />
                    Thẻ dịch vụ / Combo đang chọn dùng
                  </h3>
                  <div className="space-y-1.5">
                    {serviceCardsUsed.map((card, index) => (
                      <div
                        key={index}
                        className="bg-white rounded border border-sky-200 p-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-gray-900 truncate">
                              {card.voucher_name}
                            </p>
                            <div className="flex items-center gap-2 text-[10px] text-gray-500 mt-0.5">
                              <span className="bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded font-medium">
                                {card.type === CardType.ByUsageCount
                                  ? "Thẻ số lần"
                                  : "Thẻ Combo"}
                              </span>
                              {card.code && (
                                <>
                                  <span className="text-gray-400">•</span>
                                  <span className="font-mono">{card.code}</span>
                                </>
                              )}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            {card.type === CardType.ByUsageCount && (
                              <div className="space-y-0.5 text-right">
                                <div className="inline-flex items-center rounded bg-sky-100 px-2 py-1 text-[10px] font-semibold text-sky-700">
                                  {card.selected_uses || 0} buổi đang chọn
                                </div>
                                <p className="text-[10px] text-gray-500">
                                  Còn lại sau thanh toán:{" "}
                                  <span className="font-semibold text-sky-700">
                                    {card.remaining_uses_after_payment ?? 0}
                                  </span>
                                  <span className="text-gray-400 mx-0.5">/</span>
                                  <span>{getVoucherInitialUses(card)}</span>
                                </p>
                              </div>
                            )}
                            {card.type === CardType.Combo && (
                              <div className="text-[10px] text-sky-700 bg-sky-100 px-2 py-1 rounded font-medium">
                                {card.selectedServices?.length || 0} hạng mục đang chọn
                              </div>
                            )}
                          </div>
                        </div>
                        {card.type === CardType.Combo && (
                          <div className="mt-2 w-full space-y-2 border-t border-sky-100 pt-2">
                            {card.selectedServices?.length > 0 && (
                              <div className="rounded-md border border-sky-200 bg-sky-50/70 p-2">
                                <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-sky-700">
                                  Hạng mục đang chọn dùng
                                </p>
                                <div className="mt-1 space-y-1">
                                  {card.selectedServices.map((service: any) => (
                                    <div key={`selected-${service.serviceId}-${service.serviceName}`} className="text-xs">
                                      <div className="flex items-start justify-between gap-2">
                                        <span className="min-w-0 flex-1 font-medium text-gray-900">
                                          {service.serviceName}
                                        </span>
                                        <span className="shrink-0 font-semibold text-sky-700">
                                          {service.selectedQty}/{service.totalQty}
                                        </span>
                                      </div>
                                      {service.staffLabel && (
                                        <p className="mt-0.5 text-[10px] text-gray-500">
                                          Nhân viên phục vụ: {service.staffLabel}
                                        </p>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {card.remainingServices?.length > 0 && (
                              <div className="rounded-md border border-emerald-200 bg-emerald-50/60 p-2">
                                <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-emerald-700">
                                  Còn lại sau thanh toán
                                </p>
                                <div className="mt-1 space-y-1">
                                  {card.remainingServices.map((service: any) => (
                                    <div
                                      key={`remaining-${service.serviceId}-${service.serviceName}`}
                                      className="flex items-center justify-between gap-2 text-xs"
                                    >
                                      <span className="min-w-0 flex-1 truncate text-gray-700">
                                        {service.serviceName}
                                      </span>
                                      <span className="shrink-0 font-semibold text-emerald-700">
                                        {service.remainingQty}/{service.totalQty}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedPaymentMethod !== PaymentMethod.Multiple && (
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-foreground">
                    Khách đưa
                  </label>
                  <NumberInput
                    isMoney
                    value={paidAmount}
                    onChange={setPaidAmount}
                    className="h-11 text-base font-semibold border-2 border-input focus:border-blue-500"
                  />
                  {suggestedAmounts.length > 0 && (
                    <div className="grid grid-cols-2 gap-1.5">
                      {suggestedAmounts.map((amount) => (
                        <button
                          key={amount}
                          type="button"
                          onClick={() => setPaidAmount(amount)}
                          className="px-3 py-2 text-xs font-medium text-gray-700 bg-gray-100 border border-gray-200 rounded-lg hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 transition-all"
                        >
                          {formatCurrencyVND(amount)}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-muted-foreground">
                      Mã giao dịch
                    </label>
                    <Input
                      value={mainRefCode}
                      onChange={(event) => setMainRefCode(event.target.value)}
                      placeholder="VD: VCB-20260207-001"
                      className="h-9 text-sm"
                    />
                  </div>
                  {requiresReceiverAccount(selectedPaymentMethod) && (
                    <div className="space-y-1.5">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-muted-foreground">
                          Tài khoản nhận
                        </label>
                        <select
                          value={
                            mainReceiverAccountId
                              ? String(mainReceiverAccountId)
                              : ""
                          }
                          onChange={(event) =>
                            setMainReceiverAccountId(
                              Number(event.target.value) || undefined,
                            )
                          }
                          className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                        >
                          <option value="">Chọn tài khoản nhận</option>
                          {receiverAccountOptions.map((account) => (
                            <option key={account.id} value={String(account.id)}>
                              {account.receiver_account_number || "-"} -{" "}
                              {account.receiver_account_name || "-"}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}
                  {changeAmount > 0 && (
                    <div className="bg-green-50 border-2 border-green-200 rounded-lg p-3 mt-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-green-800">
                          Tiền thừa trả khách
                        </span>
                        <span className="text-lg font-bold text-green-700">
                          {formatCurrencyVND(changeAmount)}
                        </span>
                      </div>
                    </div>
                  )}
                  {remainingBalance > 0 && (
                    <div className="bg-amber-50 border-2 border-amber-200 rounded-lg p-3 mt-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-amber-800">
                          Còn nợ
                        </span>
                        <span className="text-lg font-bold text-amber-700">
                          {formatCurrencyVND(remainingBalance)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {selectedPaymentMethod === PaymentMethod.Multiple && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-sm font-semibold text-foreground">
                      Thanh toán nhiều hình thức
                    </label>
                    <Button
                      type="button"
                      onClick={handleAddPayment}
                      variant="outline"
                      size="sm"
                      className="h-7 px-2 text-xs gap-1 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-300 bg-transparent"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Thêm
                    </Button>
                  </div>
                  <div className="space-y-1.5">
                    {hasMoneyCard && (
                      <div className="bg-green-50 rounded border border-green-200 p-1.5">
                        <div className="flex items-center gap-1.5">
                          <div className="w-6 h-6 rounded bg-green-100 flex items-center justify-center shrink-0">
                            <Gift className="w-3 h-3 text-green-700" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-xs font-medium text-green-800">
                              Thẻ tiền
                              {moneyCardCodes.length > 0
                                ? ` (${moneyCardCodes.join(", ")})`
                                : ""}
                            </div>
                          </div>
                          <NumberInput
                            value={state.order.money_card_reduce || 0}
                            onChange={() => {}}
                            disabled
                            className="h-7 text-xs font-semibold border w-28 bg-white"
                            placeholder="0"
                          />
                        </div>
                      </div>
                    )}
                    {additionalPayments.map((payment, index) => {
                      const IconComponent =
                        paymentMethods.find((m) => m.id === payment.method)
                          ?.icon || Banknote;
                      const needsRefCode =
                        payment.method === PaymentMethod.BankTransfer ||
                        payment.method === PaymentMethod.CreditCard;

                      return (
                        <div
                          key={index}
                          className="bg-white rounded border border-gray-300 p-1.5 hover:border-blue-400 transition-colors"
                        >
                          <div className="flex items-center gap-1.5">
                            <div className="w-6 h-6 rounded bg-gray-100 flex items-center justify-center shrink-0">
                              <IconComponent className="w-3 h-3 text-gray-600" />
                            </div>
                            <select
                              value={payment.method}
                              onChange={(e) => {
                                const nextMethod = Number(
                                  e.target.value,
                                ) as PaymentMethod;
                                const fallbackAccount =
                                  receiverAccountOptions.find(
                                    (entry) => entry.is_default,
                                  ) || receiverAccountOptions[0];
                                handlePaymentUpdate(index, {
                                  method: nextMethod,
                                  ...(nextMethod ===
                                  PaymentMethod.BankTransfer ||
                                  nextMethod === PaymentMethod.CreditCard
                                    ? {
                                        receiver_branch_id: receiverBranchId,
                                        receiver_branch_bank_account_id:
                                          fallbackAccount?.id,
                                        receiver_bank_name:
                                          fallbackAccount?.receiver_bank_name,
                                        receiver_account_number:
                                          fallbackAccount?.receiver_account_number,
                                        receiver_account_name:
                                          fallbackAccount?.receiver_account_name,
                                        transfer_at: new Date().toISOString(),
                                      }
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
                              className="text-xs font-medium text-gray-900 bg-transparent border-none focus:outline-none focus:ring-1 focus:ring-blue-500 rounded w-full px-1 py-0.5 min-w-0 cursor-pointer"
                            >
                              {selectablePaymentMethods.map((method) => (
                                <option key={method.id} value={method.id}>
                                  {method.name}
                                </option>
                              ))}
                            </select>
                            <NumberInput
                              isMoney
                              value={payment.amount}
                              onChange={(value) =>
                                handlePaymentUpdate(index, { amount: value })
                              }
                              className="h-7 text-xs font-semibold border w-28 w-full"
                              placeholder="0"
                            />
                            {needsRefCode && (
                              <Input
                                value={payment.ref_code || ""}
                                onChange={(e) =>
                                  handlePaymentUpdate(index, {
                                    ref_code: e.target.value,
                                  })
                                }
                                placeholder="Mã GD"
                                className="h-7 text-xs w-20"
                              />
                            )}
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => handlePaymentRemove(index)}
                              className="h-6 w-6 p-0 hover:bg-red-50 hover:text-red-600 shrink-0"
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                          {requiresReceiverAccount(payment.method) && (
                            <div className="mt-1.5">
                              <select
                                value={
                                  payment.receiver_branch_bank_account_id
                                    ? String(
                                        payment.receiver_branch_bank_account_id,
                                      )
                                    : ""
                                }
                                onChange={(event) => {
                                  const selected = receiverAccountOptions.find(
                                    (entry) =>
                                      entry.id === Number(event.target.value),
                                  );
                                  handlePaymentUpdate(index, {
                                    receiver_branch_id: receiverBranchId,
                                    receiver_branch_bank_account_id:
                                      selected?.id,
                                    receiver_bank_name:
                                      selected?.receiver_bank_name,
                                    receiver_account_number:
                                      selected?.receiver_account_number,
                                    receiver_account_name:
                                      selected?.receiver_account_name,
                                  });
                                }}
                                className="h-7 w-full rounded border border-input bg-background px-2 text-xs"
                              >
                                <option value="">Chọn tài khoản nhận</option>
                                {receiverAccountOptions.map((account) => (
                                  <option
                                    key={account.id}
                                    value={String(account.id)}
                                  >
                                    {account.receiver_account_number || "-"} -{" "}
                                    {account.receiver_account_name || "-"}
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}
                        </div>
                      );
                    })}
                    {remainingBalance > 0 && (
                      <div className="bg-amber-50 border-2 border-amber-200 rounded-lg p-2.5 mt-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium text-amber-800">
                            Còn nợ
                          </span>
                          <span className="text-base font-bold text-amber-700">
                            {formatCurrencyVND(remainingBalance)}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                  {changeAmount > 0 && (
                    <div className="bg-green-50 border-2 border-green-200 rounded-lg p-2.5 mt-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-green-800">
                          Tiền thừa trả khách
                        </span>
                        <span className="text-base font-bold text-green-700">
                          {formatCurrencyVND(changeAmount)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-2">
                <label className="block text-sm font-semibold text-foreground">
                  Ghi chú
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Thêm ghi chú cho đơn hàng..."
                  className="w-full h-20 px-3 py-2 text-sm border-2 border-input rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-gray-200 px-4 py-3 bg-gray-50 flex items-center justify-between gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="h-10 px-6 text-sm font-medium bg-transparent"
          >
            Hủy
          </Button>
          <Button
            onClick={handleComplete}
            disabled={isLoading || remainingBalance < 0}
            className="h-10 px-8 text-sm font-semibold bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white"
          >
            {isLoading ? "Đang xử lý..." : "Hoàn tất thanh toán"}
          </Button>
        </div>
      </div>

      <CouponSelectionModal
        open={showCouponModal}
        onOpenChange={setShowCouponModal}
        couponBaseAmount={couponBaseAmount}
        eligibleCoupons={eligibleCoupons}
        ineligibleCoupons={ineligibleCoupons}
        onSelect={handleCouponApply}
      />
    </div>
  );
}
