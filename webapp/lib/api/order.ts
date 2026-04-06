import { api } from ".";
import {
  DebtStatus,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from "../types/enum";
import { IResponse, Pagination } from "./common";
import { extractOrderAdjustmentMetadata } from "@/lib/utils/order-adjustment-history";

const PATH = "/orders";
const DRAFT_PATH = "/orders";

export interface IOrderSearchParams {
  customer_id?: number;
  order_code?: string;
  customer_phone?: string;
  statuses?: OrderStatus[];
  payment_status?: PaymentStatus;
  debt_status?: DebtStatus;
  method?: PaymentMethod;
  page_size?: number;
  page_index?: number;
  text_search?: string;
  branch_id?: number;
  from_date?: string;
  to_date?: string;
}

export interface IOrderListItem {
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
  debt_remaining?: number;
  note: string | null;
  client_request_id: string | null;
  created_by: string;
  created_by_name?: string | null;
  created_date: string;
  updated_date: string;
  id: number;
}

const normalizeDebtRemaining = <T extends Pick<IOrderListItem, "status" | "grand_total" | "paid_total"> & {
  debt_remaining?: number;
}>(item: T): T => {
  const grandTotal = Math.max(0, Number(item.grand_total || 0));
  const paidTotal = Math.max(0, Number(item.paid_total || 0));
  const paidCapped = Math.min(paidTotal, grandTotal);
  const fallbackDebt = item.status === OrderStatus.Canceled
    ? 0
    : Math.max(0, grandTotal - paidCapped);
  const apiDebt = Math.max(0, Number(item.debt_remaining || 0));

  return {
    ...item,
    debt_remaining:
      apiDebt > 0 || fallbackDebt === 0
        ? apiDebt
        : fallbackDebt,
  };
};

export const getList = async (
  params: Partial<IOrderSearchParams>
): Promise<Pagination<IOrderListItem>> => {
  const res = await api.get(PATH, {
    params: {
      page_index: params.page_index,
      page_size: params.page_size,
      text_search: params.text_search,
      customer_id: params.customer_id,
      order_code: params.order_code,
      customer_phone: params.customer_phone,
      statuses: params.statuses,
      payment_status: params.payment_status,
      debt_status: params.debt_status,
      method: params.method,
      branch_id: params.branch_id,
      from_date: params.from_date,
      to_date: params.to_date,
    },
  });
  return {
    ...res.data,
    items: Array.isArray(res.data?.items)
      ? res.data.items.map((item: IOrderListItem) => normalizeDebtRemaining(item))
      : [],
  };
};

export interface IFileUploadResult {
  key?: string | null;
  url?: string | null;
  file_url?: string | null;
}

export interface ICommissionExportParams {
  from_date?: string;
  to_date?: string;
  employee_id?: number;
  commission_group_id?: number;
  branch_id?: number;
  status?: number;
  format?: string;
}

export const exportOrderData = async (
  params: { branch_id?: number } = {}
): Promise<IFileUploadResult> => {
  const res = await api.get(PATH + "/export", { params });
  return res.data;
};

export const exportProductData = async (): Promise<IFileUploadResult> => {
  const res = await api.get("/Product/ExportProductData");
  return res.data;
};

export const exportStockData = async (
  params: {
    branch_id?: number;
    text_search?: string;
    from_date?: string;
    to_date?: string;
    month?: number;
    year?: number;
  } = {}
): Promise<IFileUploadResult> => {
  const res = await api.get("/Stock/ExportStockData", { params });
  return res.data;
};

export const exportVouchersUsed = async (): Promise<IFileUploadResult> => {
  const res = await api.get("/Vouchers/ExportVouchersUsed");
  return res.data;
};

export const exportCommissionReport = async (
  params: ICommissionExportParams
): Promise<IFileUploadResult> => {
  const res = await api.get("/CommissionReport/export", {
    params: {
      ...params,
      format: params.format || "excel",
    },
  });
  return res.data;
};

export interface IOrderService {
  order_detail_id: number;
  type: number;
  ref_id: number;
  name_snapshot: string;
  unit_price: number;
  qty: number;
  discount_amount?: number | null;
  discount_percent?: number | null;
  service_employee_id?: number | null;
  service_employee_ids?: number[] | null;
  service_employee_name?: string | null;
  service_employee_names?: string[] | null;
  consultant_employee_id?: number | null;
  consultant_name?: string | null;
  sales_employee_id?: number | null;
  sales_name?: string | null;
  referrer_employee_id?: number | null;
  referrer_name?: string | null;
  created_by: string;
  created_date: string;
  updated_by: string;
  updated_date: string;
  code: string;
  id: number;
}

export interface IOrderDetails {
  items?: IOrderService[];
  services?: IOrderService[];
  voucher_infor?: IOrderVoucherInfo;
  payment_infor?: IOrderPaymentPayload & {
    additional_payments?: IOrderPaymentPayload[];
  };
  payment_info?: IOrderPaymentPayload[];
  payments?: IOrderPaymentPayload[];
  coupon_code?: string | null;
  coupon_discount_total?: number | null;
  full_name: string;
  phone_number: string;
  code: string;
  branch_id: number;
  customer_id: number;
  status: OrderStatus;
  row_version?: string;
  rowVersion?: string;
  subtotal: number;
  line_discount_total: number;
  order_discount_total: number;
  tax_total: number;
  fee_total: number;
  grand_total: number;
  paid_total: number;
  note: string | null;
  client_request_id: string | null;
  adjustment_count?: number;
  latest_adjustment_id?: number | null;
  latest_adjustment_type?: string | null;
  latest_adjustment_status?: string | null;
  latest_adjustment_reason?: string | null;
  latest_adjustment_is_forced?: boolean | null;
  latest_adjustment_approved_by?: string | null;
  latest_adjustment_approved_at?: string | null;
  latest_adjustment_created_date?: string | null;
  latest_adjustment_warning?: string | null;
  latest_adjustment_error_code?: string | null;
  created_by: string;
  created_by_name?: string | null;
  created_date: string;
  updated_by: string;
  updated_date: string;
  id: number;
}

interface OrderDetailsResponse extends IResponse {
  items: IOrderDetails;
}

export const getDetail = async (id: number): Promise<OrderDetailsResponse> => {
  const res = await api.get(PATH + "/" + id);
  return res.data;
};

export const deleteOrder = async (id: number): Promise<void> => {
  const res = await api.delete(PATH + "/" + id + "/permanent");
  return res.data;
};

export interface ICreateOrder {
  customer_id: number;
  branch_id: number;
  isWalkInCustomer?: boolean;
  walkInGender?: number | null;
  voucher_infor?: IOrderBody["voucher_infor"];
  order_infor?: IOrderBody["order_infor"];
  payment_infor?: IOrderBody["payment_infor"];
  items?: IOrderBody["items"];
}

export interface IOrderItemToBuy {
  ref_id: number;
  service_type: number;
  name_snapshot: string;
  unit_price: number;
  qty: number;
  discount_amount?: number;
  discount_percent?: number;
  code?: string;
  // Employee assignments
  service_employee_ids?: number[]; // Multiple service employees
  consultant_employee_id?: number; // Optional for sales
  sales_employee_id?: number; // Optional for sales
  referrer_employee_id?: number; // Optional for referrals
}

export interface IOrderBody {
  voucher_infor?: IOrderVoucherInfo;
  order_infor: {
    subtotal?: number;
    order_discount_total: number;
    coupon_code?: string;
    coupon_discount_total?: number;
    tax_total: number;
    fee_total: number;
    grand_total: number;
    paid_total: number;
    note?: string | null;
    row_version?: string;
    rowVersion?: string;
  };
  payment_infor: IOrderPaymentPayload;
  items: IOrderItemToBuy[];
}

export interface IOrderPaymentReceiverMeta {
  receiver_branch_id?: number;
  receiver_branch_bank_account_id?: number;
  receiver_bank_name?: string;
  receiver_account_number?: string;
  receiver_account_name?: string;
  transfer_at?: string;
}

export interface IOrderPaymentPayload extends IOrderPaymentReceiverMeta {
  method: number | PaymentMethod | string;
  amount?: number;
  ref_code?: string;
  payment_status?: number | PaymentStatus;
  debt_status?: number | DebtStatus;
}

export interface IOrderVoucherUsageItem {
  service_id?: number;
  qty: number;
  service_employee_ids?: number[];
}

export interface IOrderVoucherMoneyItem {
  customer_voucher_id: number;
  row_version?: string;
  amount?: number;
}

export interface IOrderVoucherUsageInfo {
  customer_voucher_id: number;
  row_version?: string;
  usage_items: IOrderVoucherUsageItem[];
}

export interface IOrderVoucherInfo {
  money?: IOrderVoucherMoneyItem[];
  combo?: IOrderVoucherUsageInfo[];
  times?: IOrderVoucherUsageInfo[];
}

export interface IOrderInfoUpdate {
  subtotal: number;
  order_discount_total?: number;
  order_discount_percent?: number | null;
  coupon_code?: string;
  coupon_discount_total?: number;
  tax_total?: number;
  fee_total?: number;
  grand_total: number;
  paid_total: number;
  note?: string | null;
  row_version?: string;
  client_request_id?: string;
}

export interface IOrderPaymentInfoUpdate {
  method: PaymentMethod | string;
  ref_code?: string;
  payment_status?: PaymentStatus;
  debt_status?: DebtStatus;
  receiver_branch_id?: number;
  receiver_branch_bank_account_id?: number;
  receiver_bank_name?: string;
  receiver_account_number?: string;
  receiver_account_name?: string;
  transfer_at?: string;
}

export interface IOrderFullUpdateBody {
  voucher_infor?: IOrderVoucherInfo;
  order_infor: IOrderInfoUpdate;
  payment_infor?: IOrderPaymentInfoUpdate;
  additional_payments?: Array<IOrderPaymentPayload>;
  completion_note?: string;
  items?: IOrderItemToBuy[];
}

export interface ICreateDraftOrderBody extends IOrderBody {
  client_request_id: string;
  customer_id: number;
  branch_id: number;
}

export interface IUpdateDraftOrderBody extends IOrderBody {
  client_request_id: string;
}

export interface IOrderItemsPatchBody {
  client_request_id: string;
  items: IOrderItemToBuy[];
}

export interface IOrderPaymentsPatchBody {
  client_request_id: string;
  payments: Array<IOrderPaymentPayload>;
}

export interface IOrderPaymentCreateBody extends IOrderPaymentPayload {}

export interface IOrderRecalculateBody {
  client_request_id: string;
}

export interface IOrderProcessingStatus {
  processing_state: number;
  processing_error: string | null;
}

export type OrderAdjustmentStatus =
  | "Approved"
  | "PendingApproval"
  | "Rejected"
  | string;

export interface IOrderAdjustmentItemDelta {
  orderItemId?: number;
  type: number;
  refId: number;
  itemName?: string;
  oldQty: number;
  newQty: number;
  oldUnitPrice?: number;
  newUnitPrice?: number;
}

export interface IOrderAdjustmentVoucherDelta {
  customerVoucherId: number;
  voucherType: "money" | "times" | "combo" | string;
  voucherName?: string;
  oldAmountUsed?: number;
  newAmountUsed?: number;
  oldUses?: number;
  newUses?: number;
  useBalance?: boolean;
  serviceDeltas?: IOrderAdjustmentVoucherServiceDelta[];
}

export interface IOrderAdjustmentVoucherServiceDelta {
  serviceId: number;
  serviceName?: string;
  oldQty: number;
  newQty: number;
}

export interface IOrderAdjustmentRequest {
  reason: string;
  orderRowVersion: string;
  adjustmentType?: string;
  originalValue?: string;
  newValue?: string;
  metadataJson?: string;
  itemDeltas?: IOrderAdjustmentItemDelta[];
  voucherDeltas?: IOrderAdjustmentVoucherDelta[];
  voucherInfor?: IOrderVoucherInfo;
  newGrandTotal?: number;
  newPaidTotal?: number;
  paymentInfor?: IOrderPaymentInfoUpdate;
  additionalPayments?: IOrderPaymentPayload[];
  preferredPaymentMethod?: PaymentMethod;
  isForced?: boolean;
}

export interface IOrderAdjustmentDto {
  id: number;
  orderDetailId: number;
  adjustmentType?: string | null;
  originalValue?: string | null;
  newValue?: string | null;
  reason: string;
  status: OrderAdjustmentStatus;
  isForced: boolean;
  approvedBy?: string | null;
  approvedAt?: string | null;
  metadataJson?: string | null;
  warning?: string | null;
  errorCode?: string | null;
  createdBy?: string | null;
  createdDate?: string | null;
  updatedBy?: string | null;
  updatedDate?: string | null;
  summaryItems?: string[];
  approvalNote?: string | null;
}

export interface IOrderAdjustmentResponse extends IResponse {
  items: IOrderAdjustmentDto;
}

export interface IOrderAdjustmentHistoryResponse extends IResponse {
  items: IOrderAdjustmentDto[];
}

const normalizeOrderAdjustment = (raw: any): IOrderAdjustmentDto => {
  const metadataJson = raw?.metadata_json ?? raw?.metadataJson ?? null
  const metadata = extractOrderAdjustmentMetadata(metadataJson)

  return {
    id: Number(raw?.id || 0),
    orderDetailId: Number(raw?.order_detail_id ?? raw?.orderDetailId ?? 0),
    adjustmentType: raw?.adjustment_type ?? raw?.adjustmentType ?? null,
    originalValue: raw?.original_value ?? raw?.originalValue ?? null,
    newValue: raw?.new_value ?? raw?.newValue ?? null,
    reason: raw?.reason ?? "",
    status: raw?.status ?? "",
    isForced: Boolean(raw?.is_forced ?? raw?.isForced),
    approvedBy: raw?.approved_by ?? raw?.approvedBy ?? null,
    approvedAt: raw?.approved_at ?? raw?.approvedAt ?? null,
    metadataJson,
    warning: raw?.warning ?? raw?.errorWarning ?? metadata.warning ?? null,
    errorCode: raw?.error_code ?? raw?.errorCode ?? metadata.errorCode ?? null,
    createdBy: raw?.created_by ?? raw?.createdBy ?? null,
    createdDate: raw?.created_date ?? raw?.createdDate ?? null,
    updatedBy: raw?.updated_by ?? raw?.updatedBy ?? null,
    updatedDate: raw?.updated_date ?? raw?.updatedDate ?? null,
    summaryItems: metadata.summaryItems,
    approvalNote: metadata.note,
  }
}

export interface IOrderItemCreateBody {
  client_request_id?: string;
  type: number;
  ref_id: number;
  name: string;
  unit_price: number;
  quantity: number;
  discount_amount?: number;
  discount_percent?: number;
  code?: string;
  service_employee_ids?: number[];
  consultant_employee_id?: number;
  sales_employee_id?: number;
  referrer_employee_id?: number;
}

export interface IOrderItemUpdateBody extends Partial<IOrderItemCreateBody> {
  client_request_id?: string;
}

export interface ICreateOrderResponse extends IResponse {
  items: {
    order_id: number;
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
    order: {
      code: string;
      created_by: string;
      created_by_name?: string | null;
      created_date: string;
      updated_by: string;
      updated_date: string;
      id: number;
      row_version?: string;
      rowVersion?: string;
    };
    items: any[];
    payments: string[];
    created_date: string;
    updated_by: string;
    updated_date: string;
    id: number;
    rowVersion?: string;
  };
}

export const createOrder = async (
  data: ICreateOrder
): Promise<ICreateOrderResponse> => {
  const res = await api.post(PATH, data);
  return res.data;
};

export const updateOrder = async (
  id: number,
  data: IOrderBody
): Promise<ICreateOrderResponse> => {
  const res = await api.put(PATH + "/" + id, data);
  return res.data;
};

export const adjustOrder = async (
  id: number,
  data: IOrderAdjustmentRequest
): Promise<IOrderAdjustmentResponse> => {
  const res = await api.post(PATH + "/" + id + "/adjust", data);
  return {
    ...res.data,
    items: res.data?.items ? normalizeOrderAdjustment(res.data.items) : normalizeOrderAdjustment(res.data),
  };
};

export const getOrderAdjustmentHistory = async (
  id: number
): Promise<IOrderAdjustmentHistoryResponse> => {
  const res = await api.get(PATH + "/" + id + "/adjustments");
  return {
    ...res.data,
    items: Array.isArray(res.data?.items)
      ? res.data.items.map((item: any) => normalizeOrderAdjustment(item))
      : [],
  };
};

/**
 * Cập nhật toàn bộ thông tin đơn hàng (voucher, items, payment, order info).
 *
 * Ví dụ payload (trừ một phần thẻ tiền):
 * {
 *   "voucher_infor": {
 *     "money": [
 *       { "customer_voucher_id": 123, "row_version": "BASE64_ROW_VERSION" }
 *     ]
 *   },
 *   "order_infor": { "subtotal": 500000, "grand_total": 500000, "paid_total": 0 },
 *   "payment_infor": { "method": "Cash" },
 *   "items": []
 * }
 */
export const updateOrderFull = async (
  id: number,
  data: IOrderFullUpdateBody
): Promise<IResponse> => {
  const res = await api.put(PATH + "/" + id, data);
  return res.data;
};

export const createOrderDraft = async (
  data: ICreateDraftOrderBody
): Promise<ICreateOrderResponse> => {
  const res = await api.post(DRAFT_PATH + "/draft", data);
  return res.data;
};

export const updateOrderDraft = async (
  id: number,
  data: IUpdateDraftOrderBody
): Promise<ICreateOrderResponse> => {
  const res = await api.put(DRAFT_PATH + "/" + id + "/draft", data);
  return res.data;
};

export const confirmOrderDraft = async (
  id: number,
  data: IUpdateDraftOrderBody
): Promise<ICreateOrderResponse> => {
  const res = await api.post(DRAFT_PATH + "/" + id + "/confirm", data);
  return res.data;
};

export const patchOrderItems = async (
  id: number,
  data: IOrderItemsPatchBody
): Promise<ICreateOrderResponse> => {
  const res = await api.patch(DRAFT_PATH + "/" + id + "/items", data);
  return res.data;
};

export const patchOrderPayments = async (
  id: number,
  data: IOrderPaymentsPatchBody
): Promise<ICreateOrderResponse> => {
  const res = await api.patch(DRAFT_PATH + "/" + id + "/payments", data);
  return res.data;
};

export const patchOrderVoucherItems = async (
  id: number,
  data: IOrderItemsPatchBody
): Promise<ICreateOrderResponse> => {
  const res = await api.patch(DRAFT_PATH + "/" + id + "/voucher-items", data);
  return res.data;
};

export const recalculateOrder = async (
  id: number,
  data: IOrderRecalculateBody
): Promise<ICreateOrderResponse> => {
  const res = await api.post(DRAFT_PATH + "/" + id + "/recalculate", data);
  return res.data;
};

export const getOrderProcessingStatus = async (
  id: number
): Promise<IOrderProcessingStatus> => {
  const res = await api.get(DRAFT_PATH + "/" + id + "/status");
  return res.data;
};

export const addOrderItem = async (
  id: number,
  data: IOrderItemCreateBody
): Promise<IResponse> => {
  const res = await api.post(PATH + "/" + id + "/items", data);
  return res.data;
};

export const updateOrderItem = async (
  id: number,
  itemId: number,
  data: IOrderItemUpdateBody
): Promise<IResponse> => {
  const res = await api.patch(PATH + "/" + id + "/items/" + itemId, data);
  return res.data;
};

export const deleteOrderItem = async (id: number, itemId: number): Promise<IResponse> => {
  const res = await api.delete(PATH + "/" + id + "/items/" + itemId);
  return res.data;
};

export const addOrderPayment = async (
  id: number,
  data: IOrderPaymentCreateBody
): Promise<IResponse> => {
  const res = await api.post(PATH + "/" + id + "/payments", data);
  return res.data;
};

export interface IOrderPaymentUpdateBody extends IOrderPaymentPayload {}

export const updateOrderPayment = async (
  id: number,
  paymentId: number,
  data: IOrderPaymentUpdateBody
): Promise<IResponse> => {
  const res = await api.put(PATH + "/" + id + "/payments/" + paymentId, data);
  return res.data;
};

export const addOrderVouchers = async (
  id: number,
  data: IOrderVoucherInfo
): Promise<IResponse> => {
  const res = await api.post(PATH + "/" + id + "/vouchers", data);
  return res.data;
};

export const cancelOrder = async (id: number): Promise<IResponse> => {
  const res = await api.put(PATH + "/" + id + "/cancel");
  return res.data;
};

export interface ICompleteOrderBody {
  balance_voucher_ids?: number[];
  additional_payment?: number;
  voucher_infor?: IOrderVoucherInfo;
  additional_payments?: IOrderPaymentPayload[];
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
}

export interface ICompleteDraftOrderBody extends ICompleteOrderBody {
  client_request_id: string;
}

export const completeOrder = async (
  id: number,
  data: ICompleteOrderBody
): Promise<ICreateOrderResponse> => {
  const res = await api.post(PATH + "/" + id + "/confirm", data);
  return res.data;
};

export const completeOrderDraft = async (
  id: number,
  data: ICompleteDraftOrderBody
): Promise<ICreateOrderResponse> => {
  const res = await api.post(DRAFT_PATH + "/" + id + "/complete", data);
  return res.data;
};

export interface IUpdateDebtBody {
  amount?: number | null;
  method?: PaymentMethod;
  ref_code?: string | null;
  additional_payments?: IOrderPaymentPayload[];
  receiver_branch_id?: number;
  receiver_branch_bank_account_id?: number;
  receiver_bank_name?: string;
  receiver_account_number?: string;
  receiver_account_name?: string;
  transfer_at?: string;
  force_complete?: boolean;
}

export interface IUpdateDebtResponse extends IResponse {
  items: {
    order_id: number;
    grand_total: number;
    paid_total: number;
    debt_remaining: number;
    status: OrderStatus;
  };
  error_message?: string | null;
}

export const updateOrderDebt = async (
  id: number,
  data: IUpdateDebtBody
): Promise<IUpdateDebtResponse> => {
  const res = await api.post(PATH + "/" + id + "/debt", data);
  return res.data;
};

export interface IGetDebtRemainingResponse extends IResponse {
  items: {
    order_id: number;
    grand_total: number;
    paid_total: number;
    debt_remaining: number;
    status: OrderStatus;
  };
}

export const getDebtRemaining = async (
  id: number
): Promise<IGetDebtRemainingResponse> => {
  const res = await api.get(PATH + "/" + id + "/debt");
  return res.data;
};

export interface IOrderOverviewData {
  items: {
    total_orders: number;
    completed_orders: number;
    processing_orders: number;
    cancelled_orders: number;
    pending_payment_orders: number;
    total_debt: number;
    revenue: number;
    completed_rate: number;
  };
  is_success: boolean;
  error_message: string | null;
}

export interface IOrderOverviewParams {
  branch_id?: number;
}

export const getOverviewData = async (
  params: Partial<IOrderOverviewParams>
): Promise<IOrderOverviewData> => {
  const res = await api.get(PATH + "/overview", {
    params,
  });
  return res.data;
};
