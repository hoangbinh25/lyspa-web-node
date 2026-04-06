import { PaymentMethod } from "@/lib/types/enum";

export const getPaymentAmount = (payment: any): number => {
  if (typeof payment?.amount === "number") return payment.amount;
  if (typeof payment?.value === "number") return payment.value;
  if (typeof payment?.total === "number") return payment.total;
  return 0;
};

export const getPaymentMethodValue = (payment: any): unknown =>
  payment?.method ??
  payment?.payment_method ??
  payment?.paymentMethod ??
  payment?.payment_method_id;

export const isCashPaymentMethod = (method: unknown): boolean => {
  if (typeof method === "number") {
    return method === PaymentMethod.Cash;
  }

  if (typeof method !== "string") {
    return false;
  }

  const normalized = method.trim().toLowerCase();
  return (
    normalized === "cash" ||
    normalized === "tiền mặt" ||
    normalized === "tien mat"
  );
};

export const calculateCashChange = ({
  amountDue,
  cashPaid,
  nonCashPaid = 0,
}: {
  amountDue: number;
  cashPaid: number;
  nonCashPaid?: number;
}) => Math.max(0, cashPaid - Math.max(amountDue - nonCashPaid, 0));
