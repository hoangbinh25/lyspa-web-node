"use client"

import { useEffect, useMemo, useState } from "react"
import { Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { NumberInput } from "@/components/ui/number-input"
import { PaymentMethod, PaymentMethodLabel } from "@/lib/types/enum"
import { useUpdateOrderDebt } from "@/queries/order"
import { useGetBranchDetail } from "@/queries/branches"
import { queryClient } from "@/queries"

type AdditionalDebtPayment = {
  method: PaymentMethod
  amount: number
  ref_code?: string
  receiver_branch_id?: number
  receiver_branch_bank_account_id?: number
  receiver_bank_name?: string
  receiver_account_number?: string
  receiver_account_name?: string
  transfer_at?: string
}

type DebtUpdateModalProps = {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  debtRemaining: number
  orderId: number
  branchId?: number
  listOrderId?: number
}

export function DebtUpdateModal({
  isOpen,
  onOpenChange,
  debtRemaining,
  orderId,
  branchId,
  listOrderId,
}: DebtUpdateModalProps) {
  const { mutate: updateDebt, isPending: isUpdatingDebt } = useUpdateOrderDebt()
  const [debtMethod, setDebtMethod] = useState<PaymentMethod>(PaymentMethod.Cash)
  const [debtAmount, setDebtAmount] = useState<string>("")
  const [debtRefCode, setDebtRefCode] = useState<string>("")
  const [additionalPayments, setAdditionalPayments] = useState<AdditionalDebtPayment[]>([])
  const [receiverBankAccountId, setReceiverBankAccountId] = useState<number | undefined>(undefined)
  const [transferAt, setTransferAt] = useState<string>("")
  const [forceComplete, setForceComplete] = useState(false)
  const { data: receiverBranchDetail } = useGetBranchDetail(branchId || 0, {
    enabled: isOpen && Boolean(branchId),
  })
  const receiverBankAccounts = useMemo(
    () => receiverBranchDetail?.bank_accounts ?? [],
    [receiverBranchDetail],
  )
  const defaultReceiverBankAccountId = useMemo(() => {
    const fallback = receiverBankAccounts.find((entry) => entry.is_default) || receiverBankAccounts[0]
    return fallback?.id
  }, [receiverBankAccounts])

  const requiresReceiverAccount = (method?: PaymentMethod) =>
    method === PaymentMethod.BankTransfer || method === PaymentMethod.CreditCard

  const createEmptyAdditionalPayment = (amount = 0): AdditionalDebtPayment => ({
    method: PaymentMethod.Cash,
    amount,
    ref_code: "",
  })

  const toDateTimeLocalValue = (input?: string | null) => {
    if (!input) return ""
    const date = new Date(input)
    if (Number.isNaN(date.getTime())) return ""
    const pad = (value: number) => String(value).padStart(2, "0")
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(
      date.getMinutes(),
    )}`
  }
  const toIsoDateTime = (input?: string) => {
    if (!input) return ""
    const date = new Date(input)
    if (Number.isNaN(date.getTime())) return ""
    return date.toISOString()
  }

  const paymentMethods = useMemo(
    () =>
      Object.values(PaymentMethod)
        .filter((value) => typeof value === "number")
        .map((value) => ({
          value: value as PaymentMethod,
          label: PaymentMethodLabel[value as PaymentMethod],
        })),
    [],
  )
  const linePaymentMethods = useMemo(
    () => paymentMethods.filter((method) => method.value !== PaymentMethod.Multiple),
    [paymentMethods],
  )
  const additionalPaymentsTotal = useMemo(
    () => additionalPayments.reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0),
    [additionalPayments],
  )

  useEffect(() => {
    if (isOpen) {
      const now = new Date().toISOString()
      setDebtMethod(PaymentMethod.Cash)
      setDebtAmount(debtRemaining.toString())
      setDebtRefCode("")
      setAdditionalPayments([createEmptyAdditionalPayment(debtRemaining)])
      setTransferAt(now)
      setReceiverBankAccountId(defaultReceiverBankAccountId)
      setForceComplete(false)
    }
  }, [debtRemaining, defaultReceiverBankAccountId, isOpen])

  useEffect(() => {
    if (!isOpen || debtMethod !== PaymentMethod.Multiple || additionalPayments.length > 0) return
    setAdditionalPayments([createEmptyAdditionalPayment(Number(debtAmount) || debtRemaining)])
  }, [additionalPayments.length, debtAmount, debtMethod, debtRemaining, isOpen])

  useEffect(() => {
    if (!isOpen || !requiresReceiverAccount(debtMethod) || receiverBankAccountId) return
    setReceiverBankAccountId(defaultReceiverBankAccountId)
  }, [debtMethod, defaultReceiverBankAccountId, isOpen, receiverBankAccountId])

  const resolveReceiverBankAccount = (accountId?: number) =>
    receiverBankAccounts.find((account) => account.id === accountId)
    || receiverBankAccounts.find((account) => account.is_default)
    || receiverBankAccounts[0]

  const normalizeAdditionalPayment = (payment: AdditionalDebtPayment) => {
    const normalizedAmount = Number(payment.amount) || 0
    const normalizedMethod = Number(payment.method) as PaymentMethod
    if (!requiresReceiverAccount(normalizedMethod)) {
      return {
        method: normalizedMethod,
        amount: normalizedAmount,
        ref_code: payment.ref_code || "",
      }
    }

    const selectedReceiverBankAccount = resolveReceiverBankAccount(
      payment.receiver_branch_bank_account_id,
    )

    return {
      method: normalizedMethod,
      amount: normalizedAmount,
      ref_code: payment.ref_code || "",
      receiver_branch_id: payment.receiver_branch_id || branchId,
      receiver_branch_bank_account_id:
        payment.receiver_branch_bank_account_id || selectedReceiverBankAccount?.id,
      receiver_bank_name:
        payment.receiver_bank_name || selectedReceiverBankAccount?.bank_name,
      receiver_account_number:
        payment.receiver_account_number || selectedReceiverBankAccount?.account_number,
      receiver_account_name:
        payment.receiver_account_name || selectedReceiverBankAccount?.account_name,
      transfer_at: payment.transfer_at || new Date().toISOString(),
    }
  }

  const handleAdditionalPaymentChange = (index: number, patch: Partial<AdditionalDebtPayment>) => {
    setAdditionalPayments((prev) =>
      prev.map((payment, currentIndex) => {
        if (currentIndex !== index) return payment
        const nextPayment = { ...payment, ...patch }
        if (!requiresReceiverAccount(nextPayment.method)) {
          nextPayment.receiver_branch_id = undefined
          nextPayment.receiver_branch_bank_account_id = undefined
          nextPayment.receiver_bank_name = undefined
          nextPayment.receiver_account_number = undefined
          nextPayment.receiver_account_name = undefined
          nextPayment.transfer_at = undefined
        }
        return nextPayment
      }),
    )
  }

  const handleAdditionalPaymentRemove = (index: number) => {
    setAdditionalPayments((prev) => {
      if (prev.length <= 1) {
        return [createEmptyAdditionalPayment(0)]
      }
      return prev.filter((_, currentIndex) => currentIndex !== index)
    })
  }

  const handleSubmit = () => {
    const normalizedAdditionalPayments =
      debtMethod === PaymentMethod.Multiple
        ? additionalPayments
            .map(normalizeAdditionalPayment)
            .filter((payment) => payment.amount > 0)
        : []
    const amountValue =
      debtMethod === PaymentMethod.Multiple
        ? normalizedAdditionalPayments.reduce((sum, payment) => sum + payment.amount, 0)
        : Number(debtAmount)
    if (!forceComplete && debtRemaining <= 0) {
      toast.error("Đơn hàng đã trả đủ, không thể cập nhật công nợ.")
      return
    }
    if (!forceComplete && (!amountValue || amountValue <= 0)) {
      toast.error("Vui lòng nhập số tiền trả thêm.")
      return
    }
    if (debtMethod === PaymentMethod.Multiple && normalizedAdditionalPayments.length === 0) {
      toast.error("Vui lòng thêm ít nhất một hình thức thanh toán.")
      return
    }
    if (amountValue > debtRemaining) {
      toast.error("Số tiền trả thêm vượt quá công nợ còn lại.")
      return
    }
    if (
      debtMethod === PaymentMethod.Multiple &&
      normalizedAdditionalPayments.some((payment) => payment.method === PaymentMethod.Multiple)
    ) {
      toast.error("Mỗi dòng thanh toán chỉ được chọn một hình thức cụ thể.")
      return
    }
    const selectedReceiverBankAccount = resolveReceiverBankAccount(receiverBankAccountId)
    if (
      requiresReceiverAccount(debtMethod) &&
      (!selectedReceiverBankAccount?.id ||
        !selectedReceiverBankAccount.bank_name ||
        !selectedReceiverBankAccount.account_number ||
        !selectedReceiverBankAccount.account_name)
    ) {
      toast.error("Vui lòng chọn tài khoản nhận hợp lệ cho giao dịch chuyển khoản/quẹt thẻ.")
      return
    }
    if (
      debtMethod === PaymentMethod.Multiple &&
      normalizedAdditionalPayments.some(
        (payment) =>
          requiresReceiverAccount(payment.method) &&
          (!payment.receiver_branch_bank_account_id ||
            !payment.receiver_bank_name ||
            !payment.receiver_account_number ||
            !payment.receiver_account_name),
      )
    ) {
      toast.error("Có dòng chuyển khoản/quẹt thẻ chưa đủ thông tin tài khoản nhận.")
      return
    }
    updateDebt(
      {
        id: orderId,
        data: {
          amount: amountValue > 0 ? amountValue : null,
          method: debtMethod,
          ref_code: debtMethod === PaymentMethod.Multiple ? null : debtRefCode || null,
          additional_payments:
            debtMethod === PaymentMethod.Multiple ? normalizedAdditionalPayments : undefined,
          ...(requiresReceiverAccount(debtMethod)
            ? {
                receiver_branch_id: branchId,
                receiver_branch_bank_account_id: selectedReceiverBankAccount?.id,
                receiver_bank_name: selectedReceiverBankAccount?.bank_name,
                receiver_account_number: selectedReceiverBankAccount?.account_number,
                receiver_account_name: selectedReceiverBankAccount?.account_name,
                transfer_at: transferAt || new Date().toISOString(),
              }
            : {}),
          force_complete: forceComplete,
        },
      },
      {
        onSuccess: () => {
          onOpenChange(false)
          queryClient.invalidateQueries({ queryKey: ["order-debt-remaining"] })
          queryClient.invalidateQueries({ queryKey: ["orderCompleted"] })
          queryClient.invalidateQueries({ queryKey: ["list-orders"] })
          queryClient.invalidateQueries({ queryKey: ["orderOverview"] })
          queryClient.invalidateQueries({ queryKey: ["order-detail", orderId] })
          if (listOrderId) {
            queryClient.invalidateQueries({
              queryKey: ["list-orders-page", listOrderId],
            })
          }
        },
      },
    )
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Cập nhật công nợ</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-border bg-muted/50 px-4 py-3">
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Còn nợ</span>
                <span className="font-semibold text-rose-600 text-lg">
                  {new Intl.NumberFormat("vi-VN").format(debtRemaining)} ₫
                </span>
              </div>
            </div>
            <div className="rounded-lg border border-border bg-muted/50 px-4 py-3">
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">
                  {debtMethod === PaymentMethod.Multiple ? "Tổng tiền thu lần này" : "Số tiền thu lần này"}
                </span>
                <span className="font-semibold text-emerald-600 text-lg">
                  {new Intl.NumberFormat("vi-VN").format(
                    debtMethod === PaymentMethod.Multiple
                      ? additionalPaymentsTotal
                      : Number(debtAmount) || 0,
                  )}{" "}
                  ₫
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Số tiền trả thêm</Label>
            <NumberInput
              min={0}
              isMoney
              placeholder={debtMethod === PaymentMethod.Multiple ? "Tự tính theo các dòng bên dưới" : "Nhập số tiền"}
              value={debtMethod === PaymentMethod.Multiple ? additionalPaymentsTotal : debtAmount}
              onChange={(value) => {
                if (debtMethod === PaymentMethod.Multiple) return
                setDebtAmount(value.toString())
              }}
              className="w-full"
              disabled={debtMethod === PaymentMethod.Multiple}
            />
          </div>

          <div className="space-y-2">
            <Label>Hình thức thanh toán</Label>
            <Select
              value={debtMethod.toString()}
              onValueChange={(value) => setDebtMethod(Number(value) as PaymentMethod)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Chọn phương thức" />
              </SelectTrigger>
              <SelectContent>
                {paymentMethods.map((method) => (
                  <SelectItem key={method.value} value={method.value.toString()}>
                    {method.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {debtMethod === PaymentMethod.Multiple ? (
            <div className="space-y-3 rounded-lg border border-border/70 bg-muted/20 p-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium text-sm">Các hình thức trong lần trả này</p>
                  <p className="text-xs text-muted-foreground">
                    Mỗi dòng là một phương thức thanh toán thuộc cùng một lần cập nhật nợ.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setAdditionalPayments((prev) => [...prev, createEmptyAdditionalPayment(0)])
                  }
                >
                  <Plus className="mr-1 h-4 w-4" />
                  Thêm dòng
                </Button>
              </div>

              <div className="space-y-3">
                {additionalPayments.map((payment, index) => (
                  <div key={`${index}-${payment.method}-${payment.amount}`} className="rounded-lg border bg-white p-3 shadow-sm">
                    <div className="grid gap-3 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_auto]">
                      <div className="space-y-2">
                        <Label>Hình thức</Label>
                        <Select
                          value={String(payment.method)}
                          onValueChange={(value) =>
                            handleAdditionalPaymentChange(index, {
                              method: Number(value) as PaymentMethod,
                            })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Chọn phương thức" />
                          </SelectTrigger>
                          <SelectContent>
                            {linePaymentMethods.map((method) => (
                              <SelectItem key={method.value} value={String(method.value)}>
                                {method.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label>Số tiền</Label>
                        <NumberInput
                          min={0}
                          isMoney
                          value={payment.amount}
                          onChange={(value) =>
                            handleAdditionalPaymentChange(index, {
                              amount: value,
                            })
                          }
                        />
                      </div>

                      <div className="flex items-end">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => handleAdditionalPaymentRemove(index)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="mt-3 space-y-2">
                      <Label>Mã tham chiếu</Label>
                      <Input
                        placeholder="VD: BIDV-0123"
                        value={payment.ref_code || ""}
                        onChange={(event) =>
                          handleAdditionalPaymentChange(index, {
                            ref_code: event.target.value,
                          })
                        }
                      />
                    </div>

                    {requiresReceiverAccount(payment.method) && (
                      <div className="mt-3 grid gap-3">
                        <div className="space-y-2">
                          <Label>Tài khoản nhận</Label>
                          <Select
                            value={
                              payment.receiver_branch_bank_account_id
                                ? String(payment.receiver_branch_bank_account_id)
                                : defaultReceiverBankAccountId
                                  ? String(defaultReceiverBankAccountId)
                                  : undefined
                            }
                            onValueChange={(value) =>
                              handleAdditionalPaymentChange(index, {
                                receiver_branch_bank_account_id: Number(value),
                              })
                            }
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Chọn tài khoản nhận" />
                            </SelectTrigger>
                            <SelectContent>
                              {receiverBankAccounts.map((account) => (
                                <SelectItem key={account.id} value={String(account.id)}>
                                  {account.bank_name} - {account.account_number || "-"} -{" "}
                                  {account.account_name || "-"}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label>Thời gian chuyển khoản</Label>
                          <Input
                            type="datetime-local"
                            value={toDateTimeLocalValue(payment.transfer_at)}
                            onChange={(event) =>
                              handleAdditionalPaymentChange(index, {
                                transfer_at: toIsoDateTime(event.target.value),
                              })
                            }
                          />
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <>
              {requiresReceiverAccount(debtMethod) && (
                <>
                  <div className="space-y-2">
                    <Label>Tài khoản nhận</Label>
                    <Select
                      value={receiverBankAccountId ? String(receiverBankAccountId) : undefined}
                      onValueChange={(value) => setReceiverBankAccountId(Number(value))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Chọn tài khoản nhận" />
                      </SelectTrigger>
                      <SelectContent>
                        {receiverBankAccounts.map((account) => (
                          <SelectItem key={account.id} value={String(account.id)}>
                            {account.bank_name} - {account.account_number || "-"} - {account.account_name || "-"}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Thời gian chuyển khoản</Label>
                    <Input
                      type="datetime-local"
                      value={toDateTimeLocalValue(transferAt)}
                      onChange={(event) => setTransferAt(toIsoDateTime(event.target.value))}
                    />
                  </div>
                </>
              )}

              <div className="space-y-2">
                <Label>Mã tham chiếu</Label>
                <Input
                  placeholder="VD: BIDV-0123"
                  value={debtRefCode}
                  onChange={(event) => setDebtRefCode(event.target.value)}
                />
              </div>
            </>
          )}

          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={forceComplete}
              onCheckedChange={(value) => setForceComplete(Boolean(value))}
            />
            <span>Đánh dấu hoàn thành dù còn nợ</span>
          </label>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Hủy
          </Button>
          <Button
            className="bg-emerald-600 hover:bg-emerald-700"
            onClick={handleSubmit}
            disabled={isUpdatingDebt}
          >
            {isUpdatingDebt ? "Đang cập nhật..." : "Xác nhận"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
