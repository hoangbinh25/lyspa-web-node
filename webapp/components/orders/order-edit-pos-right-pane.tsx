"use client";

import { useEffect, useMemo, useState } from "react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NumberInput } from "@/components/ui/number-input";
import { useOrderForm } from "@/contexts/order-form-context";
import { DebtStatus, PaymentMethod, PaymentStatus } from "@/lib/types/enum";
import { cn } from "@/lib/utils";
import { formatCurrencyVND } from "@/lib/utils/currency";
import { useGetBranchDetail } from "@/queries/branches";
import {
  Banknote,
  CreditCard,
  Landmark,
  Phone,
  ReceiptText,
  UserRound,
  Wallet,
} from "lucide-react";

type PaymentMethodOption = {
  value: PaymentMethod;
  label: string;
  icon: typeof Banknote;
};

export interface OrderEditPosRightPaneConfirmPayload {
  method: PaymentMethod;
  collectedAmount: number;
  nextPaidTotal: number;
  remainingDebt: number;
}

export interface OrderEditPosRightPaneProps {
  className?: string;
  isEditable?: boolean;
  onConfirm?: (payload: OrderEditPosRightPaneConfirmPayload) => void;
}

const PAYMENT_METHOD_OPTIONS: PaymentMethodOption[] = [
  { value: PaymentMethod.Cash, label: "Tiền mặt", icon: Banknote },
  { value: PaymentMethod.BankTransfer, label: "Chuyển khoản", icon: Landmark },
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

export function OrderEditPosRightPane({
  className,
  isEditable = true,
  onConfirm,
}: OrderEditPosRightPaneProps) {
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
  const orderDiscount = Math.max(0, Number(state.order.order_discount_total || 0));
  const couponDiscount = Math.max(0, Number(state.order.coupon_discount_total || 0));
  const totalDiscount = lineDiscount + orderDiscount + couponDiscount;
  const amountDue = Math.max(0, (state.order.grand_total || 0) - moneyCardReduce);
  const paidAmount = paymentEntries.length
    ? paymentEntriesTotal
    : Math.max(0, Number(state.order.paid_total || 0));
  const remainingDebt = Math.max(0, amountDue - paidAmount);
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
  }, [defaultBankAccount, paymentsPatch, selectedMethod, state.branch_id, state.payments.transfer_at]);

  const handleSelectMethod = (method: PaymentMethod) => {
    setSelectedMethod(method);
    paymentsPatch({
      method,
      ...(requiresReceiverAccount(method) && defaultBankAccount
        ? {
            receiver_branch_id: state.branch_id || undefined,
            receiver_branch_bank_account_id: defaultBankAccount.id,
            receiver_bank_name: defaultBankAccount.bank_name,
            receiver_account_number: defaultBankAccount.account_number || "",
            receiver_account_name: defaultBankAccount.account_name || "",
            transfer_at: state.payments.transfer_at || new Date().toISOString(),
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

    orderPatch({ paid_total: nextPaidTotal });
    paymentsPatch({
      method: selectedMethod,
      payment_status:
        nextPaidTotal > 0 ? PaymentStatus.Completed : PaymentStatus.Unpaid,
      debt_status: nextRemainingDebt > 0 ? DebtStatus.Yes : DebtStatus.No,
      additional_payments: nextEntries,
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
    (!requiresReceiverAccount(selectedMethod) || Boolean(defaultBankAccount));

  return (
    <div className={cn("flex w-[30%] flex-col overflow-hidden bg-gray-50", className)}>
      <div className="flex-1 overflow-y-auto">
        <section className="border-b border-gray-200 bg-white p-4">
          <div className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-gray-400">
            <UserRound className="h-3.5 w-3.5" />
            Khách hàng
          </div>

          <div className="flex items-center gap-3">
            <Avatar className="h-11 w-11 rounded-full">
              <AvatarFallback className="bg-emerald-100 text-sm font-semibold text-emerald-700">
                {getInitials(state.customer.name)}
              </AvatarFallback>
            </Avatar>

            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-gray-900">
                {state.customer.name || "Khách lẻ"}
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-xs text-gray-500">
                <Phone className="h-3.5 w-3.5" />
                {state.customer.phone_number || "Chưa có số điện thoại"}
              </div>
            </div>
          </div>
        </section>

        <section className="border-b border-gray-200 bg-white p-4">
          <div className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-gray-400">
            <ReceiptText className="h-3.5 w-3.5" />
            Giảm giá đơn
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="mb-1 text-xs text-gray-500">Giảm theo tiền</div>
              <NumberInput
                value={orderDiscount}
                onChange={(value) =>
                  orderPatch({
                    order_discount_total: roundCurrency(value),
                    order_discount_rate: 0,
                  })
                }
                isMoney
                disabled={!isEditable}
                className="h-9 border-gray-200 bg-white text-right shadow-none"
              />
            </div>

            <div>
              <div className="mb-1 text-xs text-gray-500">Giảm theo %</div>
              <div className="relative">
                <NumberInput
                  value={state.order.order_discount_rate || 0}
                  onChange={(value) =>
                    orderPatch({
                      order_discount_rate: Math.min(100, roundCurrency(value)),
                      order_discount_total: 0,
                    })
                  }
                  disabled={!isEditable}
                  className="h-9 border-gray-200 bg-white pr-8 text-right shadow-none"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-400">
                  %
                </span>
              </div>
            </div>
          </div>

          {couponDiscount > 0 ? (
            <div className="mt-3 border-t border-gray-100 pt-3 text-xs text-gray-500">
              Mã giảm giá đang áp dụng:{" "}
              <span className="font-semibold text-gray-700">
                {state.order.coupon_code || "Coupon"}
              </span>{" "}
              ({formatCurrencyVND(couponDiscount)})
            </div>
          ) : null}
        </section>

        <section className="border-b border-gray-200 bg-white p-4">
          <div className="mb-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-gray-400">
            Tổng kết tiền
          </div>

          <div className="space-y-2 border-b border-gray-100 pb-3 text-sm">
            <div className="flex items-center justify-between text-gray-600">
              <span>Tạm tính</span>
              <span className="font-medium text-gray-900">{formatCurrencyVND(subtotal)}</span>
            </div>
            <div className="flex items-center justify-between text-gray-600">
              <span>Giảm theo dòng</span>
              <span className={cn("font-medium", lineDiscount > 0 ? "text-rose-600" : "text-gray-400")}>
                {lineDiscount > 0 ? `- ${formatCurrencyVND(lineDiscount)}` : formatCurrencyVND(0)}
              </span>
            </div>
            <div className="flex items-center justify-between text-gray-600">
              <span>Giảm giá đơn</span>
              <span className={cn("font-medium", orderDiscount > 0 ? "text-rose-600" : "text-gray-400")}>
                {orderDiscount > 0 ? `- ${formatCurrencyVND(orderDiscount)}` : formatCurrencyVND(0)}
              </span>
            </div>
            <div className="flex items-center justify-between text-gray-600">
              <span>Voucher / thẻ tiền</span>
              <span className={cn("font-medium", moneyCardReduce > 0 ? "text-rose-600" : "text-gray-400")}>
                {moneyCardReduce > 0 ? `- ${formatCurrencyVND(moneyCardReduce)}` : formatCurrencyVND(0)}
              </span>
            </div>
            <div className="flex items-center justify-between text-gray-600">
              <span>Tổng giảm</span>
              <span className={cn("font-semibold", totalDiscount > 0 ? "text-rose-600" : "text-gray-400")}>
                {totalDiscount > 0 ? `- ${formatCurrencyVND(totalDiscount)}` : formatCurrencyVND(0)}
              </span>
            </div>
          </div>

          <div className="space-y-3 pt-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-gray-400">
                CẦN TRẢ
              </span>
              <span className="text-2xl font-bold tabular-nums text-gray-900">
                {formatCurrencyVND(amountDue)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-gray-400">
                ĐÃ THU
              </span>
              <span className="text-2xl font-bold tabular-nums text-emerald-600">
                {formatCurrencyVND(paidAmount)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-gray-400">
                CÒN NỢ
              </span>
              <span
                className={cn(
                  "text-3xl font-extrabold tabular-nums",
                  remainingDebt > 0 ? "text-rose-600" : "text-emerald-600",
                )}
              >
                {formatCurrencyVND(remainingDebt)}
              </span>
            </div>
          </div>
        </section>

        <section className="bg-white p-4">
          <div className="mb-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-gray-400">
            Thu tiền
          </div>

          <div className="overflow-hidden border border-gray-200">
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
                      "flex h-10 flex-1 items-center justify-center gap-1.5 text-sm font-semibold transition-colors",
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

          <div className="mt-4">
            <div className="mb-1 text-xs text-gray-500">Mã giao dịch</div>
            <Input
              value={state.payments.ref_code || ""}
              onChange={(event) => paymentsPatch({ ref_code: event.target.value })}
              disabled={!isEditable}
              placeholder="Nhập mã giao dịch nếu có"
              className="h-9 border-gray-200 text-sm shadow-none"
            />
          </div>

          <div className="mt-3">
            <div className="mb-1 text-xs text-gray-500">Số tiền thu</div>
            <NumberInput
              value={paymentInput}
              onChange={(value) => setPaymentInput(roundCurrency(value))}
              isMoney
              disabled={!isEditable}
              className="h-10 border-gray-200 bg-white text-right text-sm font-semibold shadow-none"
            />
          </div>

          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => setPaymentInput(roundCurrency(remainingDebt))}
              disabled={!isEditable}
              className="border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Thu đủ
            </button>
            <button
              type="button"
              onClick={() => setPaymentInput(roundCurrency(remainingDebt / 2))}
              disabled={!isEditable}
              className="border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Thu 50%
            </button>
          </div>

          {requiresReceiverAccount(selectedMethod) ? (
            <div
              className={cn(
                "mt-4 border px-3 py-3 text-sm",
                defaultBankAccount
                  ? "border-gray-200 bg-gray-50 text-gray-700"
                  : "border-amber-200 bg-amber-50 text-amber-700",
              )}
            >
              {defaultBankAccount ? (
                <>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-gray-400">
                    Tài khoản nhận mặc định
                  </div>
                  <div className="mt-1 font-medium text-gray-900">
                    {defaultBankAccount.bank_name}
                  </div>
                  <div className="mt-0.5 text-xs">
                    {defaultBankAccount.account_number} - {defaultBankAccount.account_name}
                  </div>
                </>
              ) : (
                "Chi nhánh hiện chưa có tài khoản nhận mặc định cho phương thức này."
              )}
            </div>
          ) : null}

          <div className="mt-4 border-t border-gray-100 pt-4">
            <div className="mb-2 text-xs text-gray-500">
              Lịch sử thanh toán ({paymentEntries.length})
            </div>

            {paymentEntries.length > 0 ? (
              <div className="space-y-2">
                {paymentEntries.map((entry, index) => {
                  const method = PAYMENT_METHOD_OPTIONS.find(
                    (option) => option.value === entry.method,
                  );

                  return (
                    <div
                      key={`${entry.method}-${entry.amount}-${entry.ref_code || index}-${index}`}
                      className="flex items-center justify-between border border-gray-200 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-gray-900">
                          {method?.label || "Thanh toán"}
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
              <div className="border border-dashed border-gray-200 px-3 py-3 text-sm text-gray-500">
                Chưa có lần thu tiền nào.
              </div>
            )}
          </div>

          <Button
            type="button"
            onClick={handleConfirmPayment}
            disabled={!canConfirm}
            className="mt-4 h-14 w-full bg-emerald-600 text-base font-bold text-white hover:bg-emerald-700"
          >
            <Wallet className="h-5 w-5" />
            XÁC NHẬN THU: {formatCurrencyVND(confirmAmount)}
          </Button>
        </section>
      </div>
    </div>
  );
}
