"use client";

import { useEffect, useMemo, useState } from "react";

import { useOrderForm } from "@/contexts/order-form-context";
import { useGetBranchDetail } from "@/queries/branches";
import { DebtStatus, PaymentMethod, PaymentStatus } from "@/lib/types/enum";
import { formatCurrencyVND } from "@/lib/utils/currency";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { NumberInput } from "@/components/ui/number-input";
import { Banknote, CreditCard, Landmark, Wallet } from "lucide-react";

type PaymentMethodOption = {
  value: PaymentMethod;
  label: string;
  icon: typeof Banknote;
};

export interface PaymentExecutionSubmitPayload {
  method: PaymentMethod;
  collectedAmount: number;
  nextPaidTotal: number;
  remainingDebt: number;
}

export interface PaymentExecutionCardProps {
  className?: string;
  isEditable?: boolean;
  onConfirm?: (payload: PaymentExecutionSubmitPayload) => void;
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

export function PaymentExecutionCard({
  className,
  isEditable = true,
  onConfirm,
}: PaymentExecutionCardProps) {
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
        (account) => account.id && account.bank_name && account.account_number && account.account_name,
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
    () => state.voucher_infor.money.reduce((sum, entry) => sum + (entry.amount || 0), 0),
    [state.voucher_infor.money],
  );

  const amountDue = Math.max(0, (state.order.grand_total || 0) - moneyCardReduce);
  const paidAmount = paymentEntries.length
    ? paymentEntriesTotal
    : Math.max(0, Number(state.order.paid_total || 0));
  const remainingDebt = Math.max(0, amountDue - paidAmount);
  const paidProgress = amountDue > 0 ? Math.min(100, Math.round((paidAmount / amountDue) * 100)) : 100;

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
        (account) => account.id === state.payments.receiver_branch_bank_account_id,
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

  const hasValidTransferMeta = !requiresReceiverAccount(selectedMethod) || Boolean(
    state.payments.receiver_branch_bank_account_id &&
      state.payments.receiver_bank_name &&
      state.payments.receiver_account_number &&
      state.payments.receiver_account_name,
  );

  useEffect(() => {
    if (!requiresReceiverAccount(selectedMethod)) {
      return;
    }

    if (hasValidTransferMeta || !branchBankAccounts.length) {
      return;
    }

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

  const handleQuickFill = (ratio: number) => {
    setPaymentInput(roundCurrency(remainingDebt * ratio));
  };

  const handleConfirmPayment = () => {
    const collectedAmount = roundCurrency(Math.min(paymentInput || remainingDebt, remainingDebt));

    if (collectedAmount <= 0) {
      return;
    }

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
      amount: collectedAmount,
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
      collectedAmount,
      nextPaidTotal,
      remainingDebt: nextRemainingDebt,
    });
  };

  const canConfirm =
    isEditable &&
    remainingDebt > 0 &&
    paymentInput > 0 &&
    hasValidTransferMeta;

  return (
    <Card className={cn("gap-0 border-gray-200 bg-white shadow-sm", className)}>
      <CardHeader className="border-b border-gray-100 px-5 py-4">
        <CardTitle className="flex items-center gap-2 text-base font-semibold text-gray-900">
          <Wallet className="h-4 w-4 text-emerald-600" />
          Ghi nhận thanh toán
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-5 px-5 py-5">
        <div className="space-y-3 rounded-2xl border border-gray-100 bg-gray-50/80 p-4">
          <div className="flex items-center justify-between gap-4 text-sm">
            <div className="min-w-0">
              <div className="text-xs font-semibold uppercase tracking-[0.08em] text-gray-400">
                Tiến độ thanh toán
              </div>
              <div className="mt-1 text-sm font-medium text-gray-700">
                Đã thu:{" "}
                <span className="font-semibold text-emerald-600">
                  {formatCurrencyVND(paidAmount)}
                </span>
              </div>
            </div>

            <div className="text-right">
              <div className="text-xs font-semibold uppercase tracking-[0.08em] text-gray-400">
                Còn nợ
              </div>
              <div
                className={cn(
                  "mt-1 text-sm font-semibold",
                  remainingDebt > 0 ? "text-rose-600" : "text-emerald-600",
                )}
              >
                {formatCurrencyVND(remainingDebt)}
              </div>
            </div>
          </div>

          <div className="h-2 overflow-hidden rounded-full bg-gray-200">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${paidProgress}%` }}
            />
          </div>

          {moneyCardReduce > 0 ? (
            <div className="text-xs text-gray-500">
              Đã trừ thẻ tiền: {formatCurrencyVND(moneyCardReduce)}
            </div>
          ) : null}
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-[0.08em] text-gray-400">
              Phương thức thanh toán
            </div>

            <div className="grid grid-cols-3 gap-2">
              {PAYMENT_METHOD_OPTIONS.map((option) => {
                const isSelected = selectedMethod === option.value;

                return (
                  <Button
                    key={option.value}
                    type="button"
                    variant="outline"
                    onClick={() => handleSelectMethod(option.value)}
                    disabled={!isEditable}
                    className={cn(
                      "h-11 justify-center rounded-xl border-gray-200 bg-white text-sm font-semibold text-gray-600 shadow-none hover:bg-gray-50",
                      isSelected &&
                        "border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-50",
                    )}
                  >
                    <option.icon className="h-4 w-4" />
                    {option.label}
                  </Button>
                );
              })}
            </div>

            {requiresReceiverAccount(selectedMethod) && !branchBankAccounts.length ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700">
                Chi nhánh hiện tại chưa có tài khoản nhận mặc định, chưa thể xác nhận thu tiền bằng phương thức này.
              </div>
            ) : null}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-semibold uppercase tracking-[0.08em] text-gray-400">
                Số tiền thu
              </div>
              <div className="text-xs text-gray-500">
                Mặc định theo số tiền còn nợ
              </div>
            </div>

            <NumberInput
              value={paymentInput}
              onChange={(value) => setPaymentInput(roundCurrency(value))}
              isMoney
              disabled={!isEditable}
              className="h-11 border-gray-200 bg-white text-base font-semibold"
            />

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleQuickFill(1)}
                disabled={!isEditable || remainingDebt <= 0}
                className="h-8 rounded-full border-gray-200 bg-gray-50 px-3 text-xs font-medium text-gray-700 hover:bg-gray-100"
              >
                [Thu đủ]
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleQuickFill(0.5)}
                disabled={!isEditable || remainingDebt <= 0}
                className="h-8 rounded-full border-gray-200 bg-gray-50 px-3 text-xs font-medium text-gray-700 hover:bg-gray-100"
              >
                [Thu 50%]
              </Button>
            </div>
          </div>

          <Button
            type="button"
            onClick={handleConfirmPayment}
            disabled={!canConfirm}
            className="h-12 w-full rounded-xl bg-emerald-600 text-sm font-bold tracking-[0.04em] text-white hover:bg-emerald-700"
          >
            XÁC NHẬN THU TIỀN
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
