import { api } from ".";
import { OrderStatus, PaymentMethod } from "../types/enum";
import { CardType } from "../types/voucher";

const PATH = "/OrderStatistic";

export interface IOrderCompleted {
  customer_id: number;
  items: {
    order_id: number;
    full_name: string;
    phone_number: string;
    code: string;
    branch_id: number;
    customer_id: number;
    status: OrderStatus;
    subtotal: number;
    line_discount_total: number;
    order_discount_total: number;
    tax_total: number;
    fee_total: number;
    grand_total: number;
    paid_total: number;
    note: string | null;
    client_request_id: string | null;
    created_by: string;
    created_date: string;
    updated_by: string;
    updated_date: string;
    id: number;
  }[];
  total_count: number;
  page_index: number;
  page_size: number;
  total_pages: number;
  total_amount: number;
  total_paid: number;
  total_debt: number
}

export interface IOrderCompletedParams {
  customer_id: number;
  page_index?: number;
  page_size?: number;
  statuses?: number[];
  payment_status?: number;
  debt_status?: number;
  branch_id?: number;
  from_date?: string;
  to_date?: string;
}

export const getOrderCompleted = async (params: IOrderCompletedParams): Promise<IOrderCompleted> => {
  const { customer_id, ...restParams } = params;
  const res = await api.get(PATH + `/${customer_id}/completed-orders`, {
    params: restParams
  });
  return res.data;
}

export interface IPaymentHistory {
  customer_id: number;
  items: {
    payment_id: number,
    order_id?: number,
    order_detail_id?: number,
    order_code: string,
    payment_date: string,
    amount: number,
    method?: PaymentMethod,
    customer_voucher_id?: number | null,
    is_money_voucher_payment?: boolean,
    is_debt_repayment?: boolean,
    method_text: string,
    note_text?: string | null,
    status_text: string,

  }[],
  total_count: number;
  page_index: number;
  page_size: number;
  total_pages: number;
  total_amount: number;
  total_paid: number;
  total_debt: number
}

export const getPaymentHistory = async (params: Partial<IPaymentHistory>): Promise<IPaymentHistory> => {
  const { customer_id, ...restParams } = params;
  const res = await api.get(PATH + `/${customer_id}/payment-history`, {
    params: restParams
  });
  return res.data;
}

export interface ICustomerVoucherUsageHistoryItem {
  service_id: number;
  service_name: string;
  qty: number;
  service_employee_ids?: number[];
  service_employee_names?: string[];
  remaining_quantity?: number | null;
  initial_quantity?: number | null;
}

export interface ICustomerVoucherUsageHistoryEntry {
  order_id: number;
  order_detail_id: number;
  order_code: string;
  used_date: string;
  order_status: string;
  customer_voucher_id: number;
  voucher_id?: number | null;
  voucher_code?: string | null;
  voucher_name: string;
  type: CardType;
  type_text: string;
  used_amount?: number | null;
  used_uses?: number | null;
  remaining_uses?: number | null;
  initial_uses?: number | null;
  remaining_balance?: number | null;
  initial_balance?: number | null;
  usage_items: ICustomerVoucherUsageHistoryItem[];
}

export interface ICustomerVoucherUsageHistory {
  items: ICustomerVoucherUsageHistoryEntry[];
  total_count: number;
  page_index: number;
  page_size: number;
  total_pages: number;
  total_amount?: number | null;
}

export interface ICustomerVoucherUsageHistoryParams {
  customer_id: number;
  page_index?: number;
  page_size?: number;
  branch_id?: number;
  from_date?: string;
  to_date?: string;
  customer_voucher_id?: number;
  type?: CardType;
}

export const getCustomerVoucherUsageHistory = async (
  params: ICustomerVoucherUsageHistoryParams,
): Promise<ICustomerVoucherUsageHistory> => {
  const { customer_id, ...restParams } = params;
  const res = await api.get(PATH + `/${customer_id}/voucher-usage-history`, {
    params: restParams,
  });
  return res.data;
};
