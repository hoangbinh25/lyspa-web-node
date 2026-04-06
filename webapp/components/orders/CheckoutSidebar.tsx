"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NumberInput } from "@/components/ui/number-input";
import { useOrderForm } from "@/contexts/order-form-context";
import type { IOrderData } from "@/contexts/reducer";
import { DebtStatus, PaymentMethod, PaymentStatus } from "@/lib/types/enum";
import { cn } from "@/lib/utils";
import { formatCurrencyVND } from "@/lib/utils/currency";
import { getDateTime } from "@/lib/utils/time";
import { useGetBranchDetail } from "@/queries/branches";
import {
  Banknote,
  CreditCard,
  Landmark,
  Pencil,
  Phone,
  Trash2,
  UserRound,
} from "lucide-react";

type PaymentMethodOption = {
  value: PaymentMethod;
  label: string;
  icon: typeof Banknote;
};

export interface CheckoutSidebarPaymentHistoryEntry {
  id: string | number;
  label: string;
  amount: number;
  method?: PaymentMethod;
  ref_code?: string;
  created_date?: string;
  receiver_bank_name?: string;
  receiver_account_number?: string;
  receiver_account_name?: string;
  transfer_at?: string;
  payment_status?: unknown;
  debt_status?: unknown;
}

export interface CheckoutSidebarConfirmPayload {
  method: PaymentMethod;
  collectedAmount: number;
  nextPaidTotal: number;
  remainingDebt: number;
}

export interface CheckoutSidebarProps {
  className?: string;
  isEditable?: boolean;
  paymentHistory?: CheckoutSidebarPaymentHistoryEntry[];
  onApplyCoupon?: (code: string) => void;
  onApplyCouponEntry?: (entry: CheckoutSidebarCouponEntry) => void;
  onRemoveCoupon?: () => void;
  eligibleCoupons?: CheckoutSidebarCouponEntry[];
  ineligibleCoupons?: CheckoutSidebarCouponEntry[];
  couponLoading?: boolean;
  onOpenCouponModal?: () => void;
  onConfirm?: (payload: CheckoutSidebarConfirmPayload) => void;
}

type EditablePaymentEntry = NonNullable<IOrderData["payments"]["additional_payments"]>[number];
type CheckoutSidebarCouponEntry = any;

const PAYMENT_METHOD_OPTIONS: PaymentMethodOption[] = [
  { value: PaymentMethod.Cash, label: "Tiền mặt", icon: Banknote },
  { value: PaymentMethod.BankTransfer, label: "CK", icon: Landmark },
  { value: PaymentMethod.CreditCard, label: "Thẻ", icon: CreditCard },
];

const ALLOWED_PAYMENT_METHODS = new Set(
  PAYMENT_METHOD_OPTIONS.map((option) => option.value),
);

const compactInputClass =
  "rounded-lg border-gray-200 bg-white px-2.5 text-sm shadow-none focus-visible:border-gray-300 focus-visible:ring-0";
const inlineFieldEditButtonClass =
  "inline-flex h-5 items-center gap-1 rounded-md border border-slate-200 bg-white px-1.5 text-[10px] font-medium text-slate-500 transition-colors hover:border-emerald-200 hover:text-emerald-700 disabled:opacity-50";

const requiresReceiverAccount = (method?: PaymentMethod) =>
  method === PaymentMethod.BankTransfer || method === PaymentMethod.CreditCard;

const roundCurrency = (value: number) => Math.max(0, Math.round(value || 0));
const getSelectedMethodClasses = (_method: PaymentMethod) => "bg-emerald-600 text-white";
const getPaymentMethodLabel = (method?: PaymentMethod) =>
  PAYMENT_METHOD_OPTIONS.find((option) => option.value === method)?.label || "Thanh toán";
const resolveEditablePaymentMethod = (method?: PaymentMethod): PaymentMethod =>
  ALLOWED_PAYMENT_METHODS.has(method as PaymentMethod)
    ? (method as PaymentMethod)
    : PaymentMethod.Cash;

const getInitials = (name?: string | null) => {
  const safe = (name ?? "").trim();
  if (!safe) return "KL";

  return safe
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
};

export function CheckoutSidebar({
  className,
  isEditable = true,
  paymentHistory = [],
  onApplyCoupon,
  onApplyCouponEntry,
  onRemoveCoupon,
  eligibleCoupons = [],
  ineligibleCoupons = [],
  couponLoading = false,
  onOpenCouponModal,
  onConfirm,
}: CheckoutSidebarProps) {
  const { state, orderPatch, paymentsPatch } = useOrderForm();
  const { data: branchDetail } = useGetBranchDetail(state.branch_id, {
    enabled: state.branch_id > 0,
  });

  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>(
    ALLOWED_PAYMENT_METHODS.has(state.payments.method)
      ? state.payments.method
      : PaymentMethod.Cash,
  );
  const [couponDraft, setCouponDraft] = useState(state.order.coupon_code || "");
  const [paymentInput, setPaymentInput] = useState(0);
  const [isSummaryEditOpen, setIsSummaryEditOpen] = useState(false);
  const [editingPaymentIndex, setEditingPaymentIndex] = useState<number | null>(null);
  const [paymentEditDraft, setPaymentEditDraft] = useState<EditablePaymentEntry | null>(null);
  const paymentAmountRef = useRef<HTMLInputElement>(null);
  const refCodeInputRef = useRef<HTMLInputElement>(null);
  const hasHydratedPersistedPaymentsRef = useRef(false);

  const branchBankAccounts = useMemo(
    () =>
      (branchDetail?.bank_accounts ?? []).filter(
        (account) =>
          account.id &&
          account.bank_name &&
          account.account_number &&
          account.account_name,
      ),
    [branchDetail?.bank_accounts],
  );

  const defaultBankAccount = useMemo(
    () =>
      branchBankAccounts.find((account) => account.is_default) ||
      branchBankAccounts[0],
    [branchBankAccounts],
  );

  const paymentEntries = state.payments.additional_payments || [];
  const paymentEntriesTotal = useMemo(
    () =>
      paymentEntries.reduce(
        (sum, entry) => sum + Math.max(0, Number(entry.amount || 0)),
        0,
      ),
    [paymentEntries],
  );

  const persistedPaidAmount = useMemo(
    () =>
      paymentHistory.reduce(
        (sum, entry) => sum + Math.max(0, Number(entry.amount || 0)),
        0,
      ),
    [paymentHistory],
  );

  const moneyCardReduce = useMemo(
    () =>
      state.voucher_infor.money.reduce(
        (sum, entry) => sum + (entry.amount || 0),
        0,
      ),
    [state.voucher_infor.money],
  );

  const subtotal = Math.max(0, Number(state.order.subtotal || 0));
  const lineDiscount = Math.max(0, Number(state.order.line_discount_total || 0));
  const baseAfterLineDiscount = Math.max(0, subtotal - lineDiscount);
  const orderAndCouponDiscount =
    Math.max(0, Number(state.order.order_discount_total || 0)) +
    Math.max(0, Number(state.order.coupon_discount_total || 0));
  const taxAndFee =
    Math.max(0, Number(state.order.tax_total || 0)) +
    Math.max(0, Number(state.order.fee_total || 0));
  const amountDue = Math.max(0, Number(state.order.grand_total || 0) - moneyCardReduce);
  const paidAmount = paymentEntries.length
    ? paymentEntriesTotal
    : Math.max(0, Number(state.order.paid_total || 0), persistedPaidAmount);
  const remainingDebt = Math.max(0, amountDue - paidAmount);
  const confirmAmount = roundCurrency(
    Math.min(paymentInput || remainingDebt, remainingDebt),
  );
  const derivedOrderDiscountAmount =
    (state.order.order_discount_total || 0) > 0
      ? Math.max(0, Number(state.order.order_discount_total || 0))
      : baseAfterLineDiscount > 0
        ? Math.round(
            (baseAfterLineDiscount * Math.max(0, Number(state.order.order_discount_rate || 0))) /
              100,
          )
        : 0;
  const derivedOrderDiscountPercent =
    (state.order.order_discount_rate || 0) > 0
      ? Math.max(0, Number(state.order.order_discount_rate || 0))
      : baseAfterLineDiscount > 0 && derivedOrderDiscountAmount > 0
        ? Math.min(
            100,
            Math.round((derivedOrderDiscountAmount / baseAfterLineDiscount) * 100),
          )
        : 0;
  const orderDiscountDisplay =
    derivedOrderDiscountAmount > 0 || derivedOrderDiscountPercent > 0
      ? `${formatCurrencyVND(derivedOrderDiscountAmount)}${
          derivedOrderDiscountPercent
            ? ` (${derivedOrderDiscountPercent}%)`
            : ""
        }`
      : "Chưa áp dụng";

  const buildReceiverMeta = (method: PaymentMethod) =>
    requiresReceiverAccount(method)
      ? {
        receiver_branch_id:
          state.payments.receiver_branch_id ??
          (state.branch_id > 0 ? state.branch_id : undefined),
        receiver_branch_bank_account_id:
          state.payments.receiver_branch_bank_account_id ??
          defaultBankAccount?.id,
        receiver_bank_name:
          state.payments.receiver_bank_name ||
          defaultBankAccount?.bank_name ||
          "",
        receiver_account_number:
          state.payments.receiver_account_number ||
          defaultBankAccount?.account_number ||
          "",
        receiver_account_name:
          state.payments.receiver_account_name ||
          defaultBankAccount?.account_name ||
          "",
        transfer_at:
          state.payments.transfer_at ||
          new Date().toISOString(),
      }
      : {
        receiver_branch_id: undefined,
        receiver_branch_bank_account_id: undefined,
        receiver_bank_name: "",
        receiver_account_number: "",
        receiver_account_name: "",
        transfer_at: undefined,
      };

  const focusField = (ref: RefObject<HTMLInputElement | null>) => {
    ref.current?.focus();
    ref.current?.select();
  };

  useEffect(() => {
    if (ALLOWED_PAYMENT_METHODS.has(state.payments.method)) {
      setSelectedMethod(state.payments.method);
    }
  }, [state.payments.method]);

  useEffect(() => {
    setPaymentInput(roundCurrency(remainingDebt));
  }, [remainingDebt]);

  useEffect(() => {
    if (!requiresReceiverAccount(selectedMethod) || !defaultBankAccount) return;

    paymentsPatch({
      method: selectedMethod,
      receiver_branch_id: state.branch_id || undefined,
      receiver_branch_bank_account_id: defaultBankAccount.id,
      receiver_bank_name: defaultBankAccount.bank_name,
      receiver_account_number: defaultBankAccount.account_number || "",
      receiver_account_name: defaultBankAccount.account_name || "",
      transfer_at: state.payments.transfer_at || new Date().toISOString(),
    });
  }, [
    defaultBankAccount,
    paymentsPatch,
    selectedMethod,
    state.branch_id,
    state.payments.transfer_at,
  ]);

  useEffect(() => {
    setCouponDraft(state.order.coupon_code || "");
  }, [state.order.coupon_code]);

  useEffect(() => {
    hasHydratedPersistedPaymentsRef.current = false;
  }, [state.order.id]);

  const syncPaymentEntries = (
    nextEntries: EditablePaymentEntry[],
    methodFallback = selectedMethod,
  ) => {
    hasHydratedPersistedPaymentsRef.current = true;

    const sanitizedEntries = nextEntries
      .map((entry) => ({
        ...entry,
        amount: roundCurrency(entry.amount),
      }));
    const activeEntries = sanitizedEntries.filter((entry) => entry.amount > 0);

    const nextPaidTotal = sanitizedEntries.reduce(
      (sum, entry) => sum + Math.max(0, Number(entry.amount || 0)),
      0,
    );
    const nextRemainingDebt = Math.max(0, amountDue - nextPaidTotal);
    const nextMethod =
      activeEntries.length > 1
        ? PaymentMethod.Multiple
        : activeEntries[0]?.method ?? methodFallback;

    orderPatch({ paid_total: nextPaidTotal });
    paymentsPatch({
      method: nextMethod,
      payment_status:
        nextPaidTotal > 0 ? PaymentStatus.Completed : PaymentStatus.Unpaid,
      debt_status: nextRemainingDebt > 0 ? DebtStatus.Yes : DebtStatus.No,
      additional_payments: sanitizedEntries,
    });
  };

  useEffect(() => {
    if (
      hasHydratedPersistedPaymentsRef.current ||
      !isEditable ||
      paymentEntries.length > 0 ||
      paymentHistory.length === 0
    ) {
      return;
    }

    const seededEntries: EditablePaymentEntry[] = paymentHistory
      .map((entry) => {
        const method = resolveEditablePaymentMethod(entry.method);

        return {
          method,
          amount: roundCurrency(entry.amount),
          ref_code: entry.ref_code || "",
          ...(requiresReceiverAccount(method)
            ? {
                receiver_branch_id: state.branch_id || undefined,
                receiver_branch_bank_account_id: defaultBankAccount?.id,
                receiver_bank_name:
                  entry.receiver_bank_name || defaultBankAccount?.bank_name || "",
                receiver_account_number:
                  entry.receiver_account_number ||
                  defaultBankAccount?.account_number ||
                  "",
                receiver_account_name:
                  entry.receiver_account_name ||
                  defaultBankAccount?.account_name ||
                  "",
                transfer_at:
                  entry.transfer_at ||
                  entry.created_date ||
                  new Date().toISOString(),
              }
            : {}),
        } satisfies EditablePaymentEntry;
      })
      .filter((entry) => entry.amount > 0);

    hasHydratedPersistedPaymentsRef.current = true;

    if (seededEntries.length === 0) return;
    syncPaymentEntries(seededEntries, seededEntries[0]?.method || selectedMethod);
  }, [
    defaultBankAccount,
    isEditable,
    orderPatch,
    paymentEntries.length,
    paymentHistory,
    paymentsPatch,
    selectedMethod,
    state.branch_id,
  ]);

  const historyRows = useMemo(
    () =>
      paymentEntries.length > 0
        ? paymentEntries
            .map((entry, index) => {
              const persistedEntry = paymentHistory[index];
              return {
                id: persistedEntry?.id ?? `payment-${index}`,
                index,
                label: persistedEntry?.label || getPaymentMethodLabel(entry.method),
                amount: roundCurrency(entry.amount),
                method: entry.method,
                ref_code: entry.ref_code || persistedEntry?.ref_code || "",
                created_date: persistedEntry?.created_date,
                receiver_bank_name:
                  entry.receiver_bank_name || persistedEntry?.receiver_bank_name || "",
                receiver_account_number:
                  entry.receiver_account_number ||
                  persistedEntry?.receiver_account_number ||
                  "",
                receiver_account_name:
                  entry.receiver_account_name ||
                  persistedEntry?.receiver_account_name ||
                  "",
                transfer_at: entry.transfer_at || persistedEntry?.transfer_at || "",
              };
            })
            .filter((entry) => entry.amount > 0)
        : paymentHistory.map((entry, index) => ({
            ...entry,
            index,
            method: entry.method,
          })),
    [paymentEntries, paymentHistory],
  );

  const openPaymentEditor = (index: number) => {
    const entry = paymentEntries[index];
    if (!entry) return;

    setEditingPaymentIndex(index);
    setPaymentEditDraft({ ...entry });
  };

  const handlePaymentEditMethodChange = (method: PaymentMethod) => {
    if (!paymentEditDraft) return;

    setPaymentEditDraft({
      ...paymentEditDraft,
      method,
      ...(requiresReceiverAccount(method)
        ? {
            receiver_branch_id:
              paymentEditDraft.receiver_branch_id ??
              (state.branch_id > 0 ? state.branch_id : undefined),
            receiver_branch_bank_account_id:
              paymentEditDraft.receiver_branch_bank_account_id ??
              defaultBankAccount?.id,
            receiver_bank_name:
              paymentEditDraft.receiver_bank_name ||
              defaultBankAccount?.bank_name ||
              "",
            receiver_account_number:
              paymentEditDraft.receiver_account_number ||
              defaultBankAccount?.account_number ||
              "",
            receiver_account_name:
              paymentEditDraft.receiver_account_name ||
              defaultBankAccount?.account_name ||
              "",
            transfer_at:
              paymentEditDraft.transfer_at || new Date().toISOString(),
          }
        : {
            receiver_branch_id: undefined,
            receiver_branch_bank_account_id: undefined,
            receiver_bank_name: "",
            receiver_account_number: "",
            receiver_account_name: "",
            transfer_at: undefined,
          }),
    });
  };

  const handleSavePaymentEdit = () => {
    if (editingPaymentIndex === null || !paymentEditDraft) return;

    const nextEntries = paymentEntries.map((entry, index) =>
      index === editingPaymentIndex
        ? {
            ...entry,
            ...paymentEditDraft,
            amount: roundCurrency(paymentEditDraft.amount),
          }
        : entry,
    );

    syncPaymentEntries(nextEntries, paymentEditDraft.method);
    setEditingPaymentIndex(null);
    setPaymentEditDraft(null);
  };

  const handleDeletePaymentEdit = () => {
    if (editingPaymentIndex === null) return;

    const nextEntries = paymentEntries.filter(
      (_, index) => index !== editingPaymentIndex,
    );
    syncPaymentEntries(nextEntries);
    setEditingPaymentIndex(null);
    setPaymentEditDraft(null);
  };

  const applyCouponDraft = () => {
    const nextCode = couponDraft.trim();

    if (!nextCode) {
      onRemoveCoupon?.();
      if (!onRemoveCoupon) {
        orderPatch({ coupon_code: "", coupon_discount_total: 0 });
      }
      return;
    }

    onApplyCoupon?.(nextCode);
  };

  const handleOrderDiscountAmountChange = (value: number) => {
    const nextValue = Math.max(0, roundCurrency(value));

    orderPatch({
      order_discount_total: Math.min(nextValue, baseAfterLineDiscount),
      order_discount_rate: 0,
    });
  };

  const handleOrderDiscountPercentChange = (value: number) => {
    const nextValue = Math.max(0, roundCurrency(value));

    orderPatch({
      order_discount_rate: Math.min(100, nextValue),
      order_discount_total: 0,
    });
  };

  const handleSelectMethod = (method: PaymentMethod) => {
    setSelectedMethod(method);
    paymentsPatch({
      method,
      ...buildReceiverMeta(method),
    });
  };

  const handleConfirmPayment = () => {
    if (confirmAmount <= 0) return;

    const seedEntries =
      paymentEntries.length > 0
        ? paymentEntries
        : paidAmount > 0
          ? [
            {
              method: selectedMethod,
              amount: paidAmount,
              ref_code: state.payments.ref_code || "",
              ...(requiresReceiverAccount(selectedMethod) && defaultBankAccount
                ? {
                  receiver_branch_id: state.branch_id || undefined,
                  receiver_branch_bank_account_id: defaultBankAccount.id,
                  receiver_bank_name: defaultBankAccount.bank_name,
                  receiver_account_number: defaultBankAccount.account_number || "",
                  receiver_account_name: defaultBankAccount.account_name || "",
                  transfer_at: state.payments.transfer_at || new Date().toISOString(),
                }
                : {}),
            },
          ]
          : [];

    const nextEntry = {
      method: selectedMethod,
      amount: confirmAmount,
      ref_code: state.payments.ref_code || "",
      ...(requiresReceiverAccount(selectedMethod) && defaultBankAccount
        ? {
          receiver_branch_id: state.branch_id || undefined,
          receiver_branch_bank_account_id: defaultBankAccount.id,
          receiver_bank_name: defaultBankAccount.bank_name,
          receiver_account_number: defaultBankAccount.account_number || "",
          receiver_account_name: defaultBankAccount.account_name || "",
          transfer_at: state.payments.transfer_at || new Date().toISOString(),
        }
        : {}),
    };

    const nextEntries = [...seedEntries, nextEntry];
    const nextPaidTotal = nextEntries.reduce(
      (sum, entry) => sum + Math.max(0, Number(entry.amount || 0)),
      0,
    );
    const nextRemainingDebt = Math.max(0, amountDue - nextPaidTotal);

    syncPaymentEntries(nextEntries, selectedMethod);

    onConfirm?.({
      method: selectedMethod,
      collectedAmount: confirmAmount,
      nextPaidTotal,
      remainingDebt: nextRemainingDebt,
    });
  };

  const canConfirm =
    isEditable &&
    confirmAmount > 0 &&
    remainingDebt > 0 &&
    (!requiresReceiverAccount(selectedMethod) || Boolean(defaultBankAccount));

  return (
    <>
      <div
        className={cn(
          "flex w-[clamp(336px,31vw,560px)] max-w-[560px] shrink-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/80 text-sm shadow-[0_1px_2px_rgba(15,23,42,0.04)]",
          className,
        )}
      >
        <div className="flex-1 overflow-y-auto p-2.5 xl:p-3">
          <div className="space-y-2.5 xl:space-y-3">
          <section className="rounded-xl border border-slate-200 bg-white px-3 py-2.5">
            <div className="mb-1 flex items-center gap-2 text-xs font-semibold text-slate-500">
              <UserRound className="h-3.5 w-3.5" />
              Khách hàng
            </div>

            <div className="flex items-center gap-2.5 rounded-lg bg-slate-50 px-2.5 py-2">
              <Avatar className="h-8 w-8 rounded-full">
                <AvatarFallback className="bg-emerald-100 text-xs font-semibold text-emerald-700">
                  {getInitials(state.customer.name)}
                </AvatarFallback>
              </Avatar>

              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-gray-900">
                  {state.customer.name || "Khách lẻ"}
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 text-xs text-gray-500">
                  <Phone className="h-3.5 w-3.5" />
                  {state.customer.phone_number || "Chưa có số điện thoại"}
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white px-3 py-2.5">
            <div className="mb-1 flex items-center justify-between gap-2">
              <div className="text-xs font-semibold text-slate-500">
                Tổng kết
              </div>
              <button
                type="button"
                onClick={() => setIsSummaryEditOpen(true)}
                disabled={!isEditable}
                className={inlineFieldEditButtonClass}
              >
                <Pencil className="h-3 w-3" />
                Sửa
              </button>
            </div>

            <div className="space-y-1 text-[13px] leading-5">
              <div className="flex items-center justify-between text-slate-600">
                <span>Tổng tiền hàng</span>
                <span className="font-medium text-slate-900">
                  {formatCurrencyVND(subtotal)}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>Giảm giá dòng</span>
                <span className="font-medium text-slate-900">
                  {formatCurrencyVND(lineDiscount)}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>Giảm giá đơn &amp; Coupon</span>
                <span className="font-medium text-slate-900">
                  {formatCurrencyVND(orderAndCouponDiscount)}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>Thuế/Phí</span>
                <span className="font-medium text-slate-900">
                  {formatCurrencyVND(taxAndFee)}
                </span>
              </div>
              {moneyCardReduce > 0 ? (
                <div className="flex items-center justify-between text-slate-600">
                  <span>Thẻ tiền sử dụng</span>
                  <span className="font-medium text-slate-900">
                    {formatCurrencyVND(moneyCardReduce)}
                  </span>
                </div>
              ) : null}
              <div className="flex items-center justify-between border-t border-slate-200 pt-1.5 text-[13px] font-semibold text-slate-900">
                <span>Cần thanh toán</span>
                <span>{formatCurrencyVND(amountDue)}</span>
              </div>
              <div className="flex items-center justify-between text-[13px] font-semibold text-slate-900">
                <span>Đã thu</span>
                <span>{formatCurrencyVND(paidAmount)}</span>
              </div>
              <div className="flex items-center justify-between pt-0.5">
                <span className="text-sm font-semibold text-slate-900">Còn nợ</span>
                <span
                  className={cn(
                    "text-sm font-bold",
                    remainingDebt > 0 ? "text-red-600" : "text-slate-900",
                  )}
                >
                  {formatCurrencyVND(remainingDebt)}
                </span>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white px-3 py-2.5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="text-xs font-semibold text-slate-500">
                Lịch sử trả tiền
              </div>
              <span className="text-[11px] text-slate-400">
                {historyRows.length} lần
              </span>
            </div>

            {historyRows.length > 0 ? (
              <div className="space-y-1.5">
                {historyRows.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-lg bg-slate-50 px-2.5 py-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-[13px] font-medium text-slate-900">
                            {entry.label || getPaymentMethodLabel(entry.method)}
                          </span>
                          {entry.ref_code ? (
                            <span className="truncate text-[11px] text-slate-400">
                              {entry.ref_code}
                            </span>
                          ) : null}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500">
                          {entry.created_date
                            ? getDateTime(entry.created_date, "datetime")
                            : entry.transfer_at
                              ? getDateTime(entry.transfer_at, "datetime")
                              : "Chưa có thời gian ghi nhận"}
                        </div>
                        {entry.receiver_bank_name || entry.receiver_account_number ? (
                          <div className="mt-0.5 truncate text-[11px] text-slate-500">
                            {[entry.receiver_bank_name, entry.receiver_account_number]
                              .filter(Boolean)
                              .join(" · ")}
                          </div>
                        ) : null}
                      </div>

                      <div className="shrink-0 text-right">
                        <div className="text-sm font-semibold text-slate-900">
                          {formatCurrencyVND(entry.amount)}
                        </div>
                        {isEditable && paymentEntries.length > 0 ? (
                          <button
                            type="button"
                            onClick={() => openPaymentEditor(entry.index)}
                            className="mt-1 text-[11px] font-medium text-emerald-700 transition-colors hover:text-emerald-800"
                          >
                            Sửa
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-slate-200 px-3 py-3 text-sm text-slate-500">
                Chưa có lịch sử trả tiền cho đơn hàng này.
              </div>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white px-3 py-2.5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="text-xs font-semibold text-slate-500">
                Ghi nhận thanh toán mới
              </div>
              <span className="text-[10px] text-slate-400">
                Chỉ thêm lần thu mới
              </span>
            </div>

            <div className="space-y-2.5 rounded-xl bg-slate-50/80 p-2.5">
              <div className="overflow-hidden rounded-lg bg-white shadow-[inset_0_0_0_1px_rgba(148,163,184,0.18)]">
                <div className="flex">
                  {PAYMENT_METHOD_OPTIONS.map((option, index) => {
                    const isSelected = selectedMethod === option.value;

                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => handleSelectMethod(option.value)}
                        disabled={!isEditable}
                        className={cn(
                          "flex h-8 min-w-0 flex-1 items-center justify-center gap-1 whitespace-nowrap px-1.5 text-[11px] font-semibold transition-colors sm:text-xs",
                          index !== 0 && "border-l border-slate-200",
                          isSelected
                            ? getSelectedMethodClasses(option.value)
                            : "bg-white text-slate-600 hover:bg-slate-50",
                        )}
                      >
                        <option.icon className="h-3.5 w-3.5" />
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="overflow-hidden rounded-lg bg-white shadow-[inset_0_0_0_1px_rgba(148,163,184,0.18)]">
                <div className="border-b border-slate-200 px-2.5 py-2">
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <label className="text-[11px] font-semibold text-slate-500">
                      Khách thanh toán lần này
                    </label>
                    <button
                      type="button"
                      onClick={() => focusField(paymentAmountRef)}
                      disabled={!isEditable}
                      className={inlineFieldEditButtonClass}
                    >
                      <Pencil className="h-3 w-3" />
                      <span className="hidden 2xl:inline">Sửa</span>
                    </button>
                  </div>
                  <NumberInput
                    ref={paymentAmountRef}
                    value={paymentInput}
                    onChange={(value) => setPaymentInput(roundCurrency(value))}
                    isMoney
                    disabled={!isEditable}
                    className={cn(
                      "h-8 border-slate-200 bg-white text-right text-sm font-semibold",
                      compactInputClass,
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 divide-slate-200">
                  <div className="px-2.5 py-2">
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <label className="text-[11px] font-semibold text-slate-500">
                        Mã giao dịch
                      </label>
                      <button
                        type="button"
                        onClick={() => focusField(refCodeInputRef)}
                        disabled={!isEditable}
                        className={inlineFieldEditButtonClass}
                      >
                        <Pencil className="h-3 w-3" />
                        <span className="hidden 2xl:inline">Sửa</span>
                      </button>
                    </div>
                    <Input
                      ref={refCodeInputRef}
                      value={state.payments.ref_code || ""}
                      onChange={(event) => paymentsPatch({ ref_code: event.target.value })}
                      disabled={!isEditable}
                      placeholder="Mã tham chiếu"
                      className={cn("h-8 border-slate-200 bg-white", compactInputClass)}
                    />
                  </div>
                </div>
              </div>

              {requiresReceiverAccount(selectedMethod) && !defaultBankAccount ? (
                <div className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-2 text-xs text-amber-700">
                  Chi nhánh hiện chưa có tài khoản nhận mặc định cho phương thức này.
                </div>
              ) : null}

              <Button
                type="button"
                onClick={handleConfirmPayment}
                disabled={!canConfirm}
                className="h-10 w-full rounded-lg bg-emerald-600 text-sm font-semibold text-white shadow-none hover:bg-emerald-700 focus-visible:ring-0"
              >
                Xác nhận thu tiền
              </Button>
            </div>
          </section>
          </div>
        </div>
      </div>

      <Dialog open={isSummaryEditOpen} onOpenChange={setIsSummaryEditOpen}>
        <DialogContent
          className="w-[calc(100vw-32px)] !max-w-[760px] p-0 sm:w-[calc(100vw-48px)] sm:!max-w-[760px]"
          centerWhenFits
        >
          <DialogHeader className="border-b border-slate-200 px-4 py-3">
            <DialogTitle className="text-base font-semibold text-slate-900">
              Tổng kết thanh toán
            </DialogTitle>
          </DialogHeader>

          <div className="max-h-[calc(100vh-132px)] min-h-0 space-y-3 overflow-y-auto px-4 py-3">
              <section className="space-y-2">
                <div className="grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
                  <div className="rounded-lg border border-slate-200 px-3 py-2">
                    <div className="text-xs font-medium text-slate-500">Tổng tiền hàng</div>
                    <div className="mt-1 font-semibold text-slate-900">
                      {formatCurrencyVND(subtotal)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 px-3 py-2">
                    <div className="text-xs font-medium text-slate-500">Giảm giá dòng</div>
                    <div className="mt-1 font-semibold text-slate-900">
                      {formatCurrencyVND(lineDiscount)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 px-3 py-2">
                    <div className="text-xs font-medium text-slate-500">Cần thanh toán</div>
                    <div className="mt-1 font-semibold text-slate-900">
                      {formatCurrencyVND(amountDue)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 px-3 py-2">
                    <div className="text-xs font-medium text-slate-500">Còn nợ</div>
                    <div
                      className={cn(
                        "mt-1 font-semibold",
                        remainingDebt > 0 ? "text-red-600" : "text-slate-900",
                      )}
                    >
                      {formatCurrencyVND(remainingDebt)}
                    </div>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400">
                  Hai giá trị này tự tính từ danh sách sản phẩm và dịch vụ, không sửa trực tiếp.
                </p>
              </section>

              <section className="space-y-2 rounded-lg border border-slate-200 px-3 py-3">
                <div>
                  <div className="text-xs font-semibold text-slate-500">
                    Giảm giá đơn hàng
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-400">
                    {orderDiscountDisplay}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-500">
                      Theo tiền VNĐ
                    </label>
                    <NumberInput
                      value={derivedOrderDiscountAmount}
                      onChange={handleOrderDiscountAmountChange}
                      disabled={!isEditable}
                      isMoney
                      className={cn(
                        "h-8 border-slate-200 bg-white text-right text-sm font-medium",
                        compactInputClass,
                      )}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-500">
                      Theo phần trăm
                    </label>
                    <NumberInput
                      value={derivedOrderDiscountPercent}
                      onChange={handleOrderDiscountPercentChange}
                      disabled={!isEditable}
                      className={cn(
                        "h-8 border-slate-200 bg-white text-right text-sm font-medium",
                        compactInputClass,
                      )}
                    />
                  </div>
                </div>
              </section>

              <section className="space-y-2 rounded-lg border border-slate-200 px-3 py-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="text-xs font-semibold text-slate-500">
                    Coupon
                  </div>
                  {onOpenCouponModal ? (
                    <button
                      type="button"
                      onClick={onOpenCouponModal}
                      disabled={!isEditable}
                      className="text-[11px] font-medium text-emerald-700 transition-colors hover:text-emerald-800 disabled:opacity-50"
                    >
                      Chọn coupon
                    </button>
                  ) : null}
                </div>

                <div className="flex gap-2">
                  <Input
                    value={couponDraft}
                    onChange={(event) => setCouponDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        applyCouponDraft();
                      }
                    }}
                    disabled={!isEditable}
                    placeholder="Nhập mã coupon"
                    className={cn("h-8 border-slate-200 bg-white", compactInputClass)}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={applyCouponDraft}
                    disabled={!isEditable}
                    className="h-8 border-slate-200 bg-white px-3 text-sm text-slate-700 shadow-none hover:bg-slate-50"
                  >
                    Áp dụng
                  </Button>
                </div>

                {state.order.coupon_code ? (
                  <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
                    <div>
                      <div className="font-medium text-slate-900">{state.order.coupon_code}</div>
                      <div className="text-[11px] text-slate-500">
                        Giảm {formatCurrencyVND(state.order.coupon_discount_total || 0)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveCoupon?.()}
                      disabled={!isEditable}
                      className="text-[11px] font-medium text-rose-600 disabled:opacity-50"
                    >
                      Bỏ coupon
                    </button>
                  </div>
                ) : null}

                {couponLoading ? (
                  <div className="text-[11px] text-slate-400">Đang tải coupon khả dụng...</div>
                ) : eligibleCoupons.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {eligibleCoupons.slice(0, 4).map((entry) => (
                      <button
                        key={entry.coupon.id || entry.coupon.code}
                        type="button"
                        onClick={() => {
                          setCouponDraft(entry.coupon.code || "");
                          onApplyCouponEntry?.(entry);
                        }}
                        disabled={!isEditable}
                        className="rounded-full border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
                      >
                        {entry.coupon.code} · {formatCurrencyVND(entry.appliedDiscountAmount)}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="text-[11px] text-slate-400">
                    Không có coupon đủ điều kiện theo dữ liệu hiện tại.
                  </div>
                )}

                {ineligibleCoupons.length > 0 ? (
                  <div className="text-[11px] text-amber-600">
                    Gần đạt: {ineligibleCoupons[0].coupon.code} cần thêm{" "}
                    {formatCurrencyVND(ineligibleCoupons[0].neededAmount)}
                  </div>
                ) : null}
              </section>

              <section className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500">Thuế</label>
                  <NumberInput
                    value={state.order.tax_total || 0}
                    onChange={(value) =>
                      orderPatch({ tax_total: Math.max(0, roundCurrency(value)) })
                    }
                    disabled={!isEditable}
                    isMoney
                    className={cn(
                      "h-8 border-slate-200 bg-white text-right text-sm font-medium",
                      compactInputClass,
                    )}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500">Phụ phí</label>
                  <NumberInput
                    value={state.order.fee_total || 0}
                    onChange={(value) =>
                      orderPatch({ fee_total: Math.max(0, roundCurrency(value)) })
                    }
                    disabled={!isEditable}
                    isMoney
                    className={cn(
                      "h-8 border-slate-200 bg-white text-right text-sm font-medium",
                      compactInputClass,
                    )}
                  />
                </div>
              </section>

              <section className="space-y-1 rounded-lg border border-slate-200 px-3 py-3 text-sm">
                <div className="flex items-center justify-between text-slate-600">
                  <span>Cần thanh toán</span>
                  <span className="font-semibold text-slate-900">
                    {formatCurrencyVND(amountDue)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-600">
                  <span>Đã thu</span>
                  <span className="font-semibold text-slate-900">
                    {formatCurrencyVND(paidAmount)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900">Còn nợ</span>
                  <span
                    className={cn(
                      "font-bold",
                      remainingDebt > 0 ? "text-red-600" : "text-slate-900",
                    )}
                  >
                    {formatCurrencyVND(remainingDebt)}
                  </span>
                </div>
              </section>
          </div>

          <DialogFooter className="border-t border-slate-200 px-4 py-3 sm:justify-between">
            <div className="text-[11px] text-slate-400">
              Các giá trị tự tính sẽ cập nhật ngay khi bạn sửa đơn hàng.
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsSummaryEditOpen(false)}
              className="h-8 border-slate-200 bg-white px-3 text-sm text-slate-700 hover:bg-slate-50"
            >
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={editingPaymentIndex !== null && Boolean(paymentEditDraft)}
        onOpenChange={(open) => {
          if (!open) {
            setEditingPaymentIndex(null);
            setPaymentEditDraft(null);
          }
        }}
      >
        <DialogContent className="max-w-lg p-0">
          <DialogHeader className="border-b border-slate-200 px-4 py-3">
            <DialogTitle className="text-base font-semibold text-slate-900">
              Chỉnh sửa lần trả tiền
            </DialogTitle>
          </DialogHeader>

          {paymentEditDraft ? (
            <>
              <div className="space-y-4 px-4 py-3">
                <section className="space-y-2">
                  <div className="text-xs font-semibold text-slate-500">
                    Phương thức thanh toán
                  </div>
                  <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                    <div className="flex">
                      {PAYMENT_METHOD_OPTIONS.map((option, index) => {
                        const isSelected = paymentEditDraft.method === option.value;
                        return (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => handlePaymentEditMethodChange(option.value)}
                            disabled={!isEditable}
                            className={cn(
                              "flex h-8 flex-1 items-center justify-center gap-1 px-2 text-[13px] font-semibold transition-colors",
                              index !== 0 && "border-l border-slate-200",
                              isSelected
                                ? getSelectedMethodClasses(option.value)
                                : "bg-white text-slate-600 hover:bg-slate-50",
                            )}
                          >
                            <option.icon className="h-3.5 w-3.5" />
                            {option.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </section>

                <section className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500">
                    Số tiền
                  </label>
                  <NumberInput
                    value={paymentEditDraft.amount}
                    onChange={(value) =>
                      setPaymentEditDraft({
                        ...paymentEditDraft,
                        amount: roundCurrency(value),
                      })
                    }
                    disabled={!isEditable}
                    isMoney
                    className={cn(
                      "h-8 border-slate-200 bg-white text-right text-sm font-medium",
                      compactInputClass,
                    )}
                  />
                </section>

                <section className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500">
                    Mã giao dịch
                  </label>
                  <Input
                    value={paymentEditDraft.ref_code || ""}
                    onChange={(event) =>
                      setPaymentEditDraft({
                        ...paymentEditDraft,
                        ref_code: event.target.value,
                      })
                    }
                    disabled={!isEditable}
                    placeholder="Mã tham chiếu"
                    className={cn("h-8 border-slate-200 bg-white", compactInputClass)}
                  />
                </section>

                {requiresReceiverAccount(paymentEditDraft.method) ? (
                  <section className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
                    <div className="text-xs font-semibold text-slate-500">
                      Tài khoản nhận
                    </div>
                    <div className="mt-1 text-slate-700">
                      {[
                        paymentEditDraft.receiver_bank_name || defaultBankAccount?.bank_name,
                        paymentEditDraft.receiver_account_number ||
                          defaultBankAccount?.account_number,
                        paymentEditDraft.receiver_account_name ||
                          defaultBankAccount?.account_name,
                      ]
                        .filter(Boolean)
                        .join(" · ") || "Chưa có thông tin tài khoản nhận"}
                    </div>
                  </section>
                ) : null}
              </div>

              <DialogFooter className="border-t border-slate-200 px-4 py-3 sm:justify-between">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleDeletePaymentEdit}
                  disabled={!isEditable}
                  className="h-8 border-rose-200 bg-white px-3 text-sm text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="mr-2 h-3.5 w-3.5" />
                  Xóa lần trả
                </Button>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditingPaymentIndex(null);
                      setPaymentEditDraft(null);
                    }}
                    className="h-8 border-slate-200 bg-white px-3 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    Hủy
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleSavePaymentEdit}
                    disabled={!isEditable}
                    className="h-8 bg-emerald-600 px-3 text-sm text-white hover:bg-emerald-700"
                  >
                    Lưu thay đổi
                  </Button>
                </div>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
