"use client";

import { useEffect, useMemo, useState } from "react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { NumberInput } from "@/components/ui/number-input";
import { useOrderForm } from "@/contexts/order-form-context";
import { useGetBranchDetail } from "@/queries/branches";
import { DebtStatus, PaymentMethod, PaymentStatus } from "@/lib/types/enum";
import { formatCurrencyVND } from "@/lib/utils/currency";
import { cn } from "@/lib/utils";
import {
  Banknote,
  CreditCard,
  Landmark,
  Phone,
  ReceiptText,
  Wallet,
} from "lucide-react";

type PaymentMethodOption = {
  value: PaymentMethod;
  label: string;
  icon: typeof Banknote;
};

export interface OrderEditRightPaneConfirmPayload {
  method: PaymentMethod;
  collectedAmount: number;
  nextPaidTotal: number;
  remainingDebt: number;
}

export interface OrderEditRightPaneProps {
  className?: string;
  isEditable?: boolean;
  onConfirm?: (payload: OrderEditRightPaneConfirmPayload) => void;
}

const PAYMENT_METHOD_OPTIONS: PaymentMethodOption[] = [
  { value: PaymentMethod.Cash, label: "Tiền mặt", icon: Banknote },
  { value: PaymentMethod.BankTransfer, label: "CK", icon: Landmark },
  { value: PaymentMethod.CreditCard, label: "Thẻ", icon: CreditCard },
];

const ALLOWED_PAYMENT_METHODS = new Set(
  PAYMENT_METHOD_OPTIONS.map((option) => option.value),
);

const requiresReceiverAccount = (method?: PaymentMethod) =>
  method === PaymentMethod.BankTransfer || method === PaymentMethod.CreditCard;

const roundCurrency = (value: number) => Math.max(0, Math.round(value || 0));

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

export function OrderEditRightPane({
  className,
  isEditable = true,
  onConfirm,
}: OrderEditRightPaneProps) {
  const { state, orderPatch, paymentsPatch } = useOrderForm();

  const { data: branchDetail } = useGetBranchDetail(state.branch_id, {
    enabled: state.branch_id > 0,
  });

  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>(
    ALLOWED_PAYMENT_METHODS.has(state.payments.method)
      ? state.payments.method
      : PaymentMethod.Cash,
  );
  const [paymentInput, setPaymentInput] = useState(0);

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

  const paymentEntries = state.payments.additional_payments || [];
  const paymentEntriesTotal = useMemo(
    () =>
      paymentEntries.reduce(
        (sum, entry) => sum + Math.max(0, Number(entry.amount || 0)),
        0,
      ),
    [paymentEntries],
  );

  const moneyCardReduce = useMemo(
    () =>
      state.voucher_infor.money.reduce(
        (sum, entry) => sum + (entry.amount || 0),
        0,
      ),
    [state.voucher_infor.money],
  );

  const amountDue = Math.max(0, (state.order.grand_total || 0) - moneyCardReduce);
  const paidAmount = paymentEntries.length
    ? paymentEntriesTotal
    : Math.max(0, Number(state.order.paid_total || 0));
  const remainingDebt = Math.max(0, amountDue - paidAmount);
  const totalDiscount =
    (state.order.line_discount_total || 0) +
    (state.order.order_discount_total || 0) +
    (state.order.coupon_discount_total || 0);

  const confirmAmount = roundCurrency(
    Math.min(paymentInput || remainingDebt, remainingDebt),
  );

  useEffect(() => {
    if (ALLOWED_PAYMENT_METHODS.has(state.payments.method)) {
      setSelectedMethod(state.payments.method);
    }
  }, [state.payments.method]);

  useEffect(() => {
    setPaymentInput(roundCurrency(remainingDebt));
  }, [remainingDebt]);

  const getDefaultTransferMeta = (method: PaymentMethod) => {
    if (!requiresReceiverAccount(method)) {
      return {
        receiver_branch_id: undefined,
        receiver_branch_bank_account_id: undefined,
        receiver_bank_name: "",
        receiver_account_number: "",
        receiver_account_name: "",
        transfer_at: undefined,
      };
    }

    const selectedBankAccount =
      branchBankAccounts.find(
        (account) =>
          account.id === state.payments.receiver_branch_bank_account_id,
      ) ??
      branchBankAccounts.find((account) => account.is_default) ??
      branchBankAccounts[0];

    if (!selectedBankAccount) {
      return {
        receiver_branch_id: state.branch_id || undefined,
        receiver_branch_bank_account_id: undefined,
        receiver_bank_name: "",
        receiver_account_number: "",
        receiver_account_name: "",
        transfer_at: state.payments.transfer_at || new Date().toISOString(),
      };
    }

    return {
      receiver_branch_id: state.branch_id || undefined,
      receiver_branch_bank_account_id: selectedBankAccount.id,
      receiver_bank_name: selectedBankAccount.bank_name,
      receiver_account_number: selectedBankAccount.account_number || "",
      receiver_account_name: selectedBankAccount.account_name || "",
      transfer_at: state.payments.transfer_at || new Date().toISOString(),
    };
  };

  const hasValidTransferMeta =
    !requiresReceiverAccount(selectedMethod) ||
    Boolean(
      state.payments.receiver_branch_bank_account_id &&
        state.payments.receiver_bank_name &&
        state.payments.receiver_account_number &&
        state.payments.receiver_account_name,
    );

  useEffect(() => {
    if (!requiresReceiverAccount(selectedMethod)) return;
    if (hasValidTransferMeta || !branchBankAccounts.length) return;

    paymentsPatch({
      method: selectedMethod,
      ...getDefaultTransferMeta(selectedMethod),
    });
  }, [
    branchBankAccounts.length,
    hasValidTransferMeta,
    paymentsPatch,
    selectedMethod,
  ]);

  const handleSelectMethod = (method: PaymentMethod) => {
    setSelectedMethod(method);
    paymentsPatch({
      method,
      ...getDefaultTransferMeta(method),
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
                method: ALLOWED_PAYMENT_METHODS.has(state.payments.method)
                  ? state.payments.method
                  : selectedMethod,
                amount: paidAmount,
                ref_code: state.payments.ref_code || "",
                ...(requiresReceiverAccount(state.payments.method)
                  ? getDefaultTransferMeta(state.payments.method)
                  : {}),
              },
            ]
          : [];

    const nextPaymentEntry = {
      method: selectedMethod,
      amount: confirmAmount,
      ref_code: state.payments.ref_code || "",
      ...(requiresReceiverAccount(selectedMethod)
        ? getDefaultTransferMeta(selectedMethod)
        : {}),
    };

    const nextEntries = [...seedEntries, nextPaymentEntry];
    const nextPaidTotal = nextEntries.reduce(
      (sum, entry) => sum + Math.max(0, Number(entry.amount || 0)),
      0,
    );
    const nextRemainingDebt = Math.max(0, amountDue - nextPaidTotal);

    orderPatch({ paid_total: nextPaidTotal });
    paymentsPatch({
      method: selectedMethod,
      payment_status:
        nextPaidTotal > 0 ? PaymentStatus.Completed : PaymentStatus.Unpaid,
      debt_status:
        nextRemainingDebt > 0.01 ? DebtStatus.Yes : DebtStatus.No,
      additional_payments: nextEntries,
      ...getDefaultTransferMeta(selectedMethod),
    });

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
    hasValidTransferMeta;

  return (
    <div className={cn("w-[35%] flex flex-col bg-gray-50", className)}>
      <div className="shrink-0 border-b border-gray-200 bg-white p-4">
        <div className="flex items-center gap-3">
          <Avatar className="h-11 w-11 rounded-xl">
            <AvatarFallback className="rounded-xl bg-emerald-100 text-sm font-semibold text-emerald-700">
              {getInitials(state.customer.name)}
            </AvatarFallback>
          </Avatar>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <div className="truncate text-sm font-semibold text-gray-900">
                {state.customer.name || "Khách lẻ"}
              </div>
              <div
                className={cn(
                  "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                  remainingDebt > 0
                    ? "bg-rose-50 text-rose-600"
                    : "bg-emerald-50 text-emerald-600",
                )}
              >
                {remainingDebt > 0 ? "Còn nợ" : "Đã thu đủ"}
              </div>
            </div>

            <div className="mt-1 flex items-center gap-1.5 text-xs text-gray-500">
              <Phone className="h-3.5 w-3.5" />
              {state.customer.phone_number || "Chưa có số điện thoại"}
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="space-y-5">
          <div className="space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-gray-400">
              Cập nhật thanh toán
            </div>

            <div className="overflow-hidden rounded-md border border-gray-200 bg-white">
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
                        "flex h-9 flex-1 items-center justify-center gap-1.5 text-sm font-semibold transition-colors",
                        index !== 0 && "border-l border-gray-200",
                        isSelected
                          ? "bg-emerald-600 text-white"
                          : "bg-white text-gray-600 hover:bg-gray-50",
                      )}
                    >
                      <option.icon className="h-4 w-4" />
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-gray-400">
                Số tiền thu
              </div>
              <div className="text-[11px] text-gray-500">
                Mặc định = còn nợ
              </div>
            </div>

            <NumberInput
              value={paymentInput}
              onChange={(value) => setPaymentInput(roundCurrency(value))}
              isMoney
              disabled={!isEditable}
              className="h-8 border-gray-200 bg-white px-2 text-right text-sm font-semibold shadow-none"
            />

            {requiresReceiverAccount(selectedMethod) && !branchBankAccounts.length ? (
              <div className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-2 text-xs text-amber-700">
                Chưa có tài khoản nhận mặc định cho phương thức này.
              </div>
            ) : null}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-gray-400">
                Lịch sử thanh toán
              </div>
              <div className="text-[11px] text-gray-500">
                {paymentEntries.length} lần thu
              </div>
            </div>

            <div className="overflow-hidden rounded-md border border-gray-200 bg-white">
              {paymentEntries.length > 0 ? (
                <div className="divide-y divide-gray-100">
                  {paymentEntries.map((entry, index) => {
                    const option = PAYMENT_METHOD_OPTIONS.find(
                      (item) => item.value === entry.method,
                    );

                    return (
                      <div
                        key={`${entry.method}-${entry.amount}-${entry.ref_code || index}-${index}`}
                        className="flex items-center justify-between gap-3 px-3 py-2"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-sm font-medium text-gray-800">
                            {option ? <option.icon className="h-3.5 w-3.5 text-gray-400" /> : null}
                            {option?.label || "Thanh toán"}
                          </div>
                          <div className="mt-0.5 text-xs text-gray-500">
                            {entry.ref_code || `Lần thu #${index + 1}`}
                          </div>
                        </div>

                        <div className="text-sm font-semibold text-gray-900">
                          {formatCurrencyVND(entry.amount || 0)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="px-3 py-4 text-sm text-gray-500">
                  Chưa có lịch sử thanh toán, sẵn sàng ghi nhận lần thu đầu tiên.
                </div>
              )}
            </div>
          </div>

          <div className="rounded-md border border-gray-200 bg-white px-3 py-3">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-gray-400">
              <ReceiptText className="h-3.5 w-3.5" />
              Tình trạng hiện tại
            </div>

            <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
              <div className="rounded-md bg-gray-50 px-3 py-2">
                <div className="text-[11px] text-gray-400">Cần trả</div>
                <div className="mt-1 font-semibold text-gray-900">
                  {formatCurrencyVND(amountDue)}
                </div>
              </div>
              <div className="rounded-md bg-gray-50 px-3 py-2">
                <div className="text-[11px] text-gray-400">Đã thu</div>
                <div className="mt-1 font-semibold text-emerald-600">
                  {formatCurrencyVND(paidAmount)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="shrink-0 border-t border-gray-200 bg-white p-4 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
        <div className="space-y-3">
          <div className="space-y-2 border-b border-gray-100 pb-3 text-sm">
            <div className="flex items-center justify-between text-gray-600">
              <span>Tạm tính</span>
              <span className="font-medium text-gray-900">
                {formatCurrencyVND(state.order.subtotal || 0)}
              </span>
            </div>
            <div className="flex items-center justify-between text-gray-600">
              <span>Giảm giá</span>
              <span className={cn("font-medium", totalDiscount > 0 ? "text-rose-600" : "text-gray-400")}>
                {totalDiscount > 0 ? `- ${formatCurrencyVND(totalDiscount)}` : formatCurrencyVND(0)}
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-gray-400">
                CẦN TRẢ
              </span>
              <span className="text-xl font-bold tabular-nums text-gray-900">
                {formatCurrencyVND(amountDue)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-gray-400">
                ĐÃ THU
              </span>
              <span className="text-xl font-bold tabular-nums text-emerald-600">
                {formatCurrencyVND(paidAmount)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-gray-400">
                CÒN NỢ
              </span>
              <span
                className={cn(
                  "text-2xl font-extrabold tabular-nums",
                  remainingDebt > 0 ? "text-rose-600" : "text-emerald-600",
                )}
              >
                {formatCurrencyVND(remainingDebt)}
              </span>
            </div>
          </div>

          <Button
            type="button"
            onClick={handleConfirmPayment}
            disabled={!canConfirm}
            className="h-14 w-full rounded-xl bg-emerald-600 text-base font-bold tracking-[0.04em] text-white hover:bg-emerald-700"
          >
            <Wallet className="h-5 w-5" />
            XÁC NHẬN THU: {formatCurrencyVND(confirmAmount)}
          </Button>
        </div>
      </div>
    </div>
  );
}
