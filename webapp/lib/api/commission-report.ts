import { api } from "."

export interface CommissionSummaryResponse {
  success: boolean;
  items: {
    total_commission: number;
    product_commission: number;
    service_commission: number;
    total_employees: number;
    total_change_percent: number | null;
    product_change_percent: number | null;
    service_change_percent: number | null;
    employee_change_count: number | null;
  };
  message: string;
}

export interface CommissionReportParams {
  from_date?: string;
  to_date?: string;
  employee_id?: number;
  commission_group_id?: number;
  branch_id?: number;
  status?: number;
  page_index?: number;
  page_size?: number;
  sort_by?: string;
  is_descending?: boolean;
}

export interface EmployeeCommissionBreakdown {
  consulting_commission: number;
  sales_commission: number;
  service_commission: number;
  referral_commission: number;
}

export interface EmployeeCommission {
  employee_id: number;
  employee_code: string;
  employee_name: string;
  group_name: string;
  branch_name: string;
  total_commission: number;
  product_commission: number;
  service_commission: number;
  payment_status: string;
  transaction_count: number;
  breakdown: EmployeeCommissionBreakdown;
}

export interface EmployeeCommissionResponse {
  success: boolean;
  items: EmployeeCommission[];
  total_count: number;
  page_index: number;
  page_size: number;
  total_pages: number;
  message: string;
}

export interface EmployeeCommissionOrder {
  order_id?: number | null;
  order_detail_id?: number | null;
  order_code: string;
  transaction_date: string;
  customer_id?: number | null;
  customer_code?: string | null;
  customer_name: string;
  customer_phone?: string | null;
  branch_name: string;
  order_total: number;
  total_commission: number;
  product_commission: number;
  service_commission: number;
  transaction_count: number;
  payment_status: string;
  item_summary?: string | null;
  breakdown: EmployeeCommissionBreakdown;
}

export interface EmployeeCommissionOrderResponse {
  success: boolean;
  items: EmployeeCommissionOrder[];
  message: string;
}

export interface CommissionChartDataPoint {
  period: string;
  date: string;
  total_amount: number;
  product_amount: number;
  service_amount: number;
}

export interface CommissionChartResponse {
  success: boolean;
  items: CommissionChartDataPoint[];
  message: string;
}

export interface BranchCommissionBreakdown {
  branch_name: string;
  consulting_commission: number;
  sales_commission: number;
  service_commission: number;
  referral_commission: number;
  total_commission: number;
}

export interface BranchAnalysisResponse {
  success: boolean;
  items: BranchCommissionBreakdown[];
  message: string;
}

const toNumber = (value: unknown, fallback = 0) => {
  const parsed = Number(value)
  return Number.isNaN(parsed) ? fallback : parsed
}

const normalizeBreakdown = (input: any): EmployeeCommissionBreakdown => ({
  consulting_commission: toNumber(input?.consulting_commission ?? input?.consultingCommission),
  sales_commission: toNumber(input?.sales_commission ?? input?.salesCommission),
  service_commission: toNumber(input?.service_commission ?? input?.serviceCommission),
  referral_commission: toNumber(input?.referral_commission ?? input?.referralCommission),
})

const normalizeEmployeeCommission = (input: any): EmployeeCommission => ({
  employee_id: toNumber(input?.employee_id ?? input?.employeeId),
  employee_code: input?.employee_code ?? input?.employeeCode ?? "",
  employee_name: input?.employee_name ?? input?.employeeName ?? "",
  group_name: input?.group_name ?? input?.groupName ?? "",
  branch_name: input?.branch_name ?? input?.branchName ?? "",
  total_commission: toNumber(input?.total_commission ?? input?.totalCommission),
  product_commission: toNumber(input?.product_commission ?? input?.productCommission),
  service_commission: toNumber(input?.service_commission ?? input?.serviceCommission),
  payment_status: input?.payment_status ?? input?.paymentStatus ?? "",
  transaction_count: toNumber(input?.transaction_count ?? input?.transactionCount),
  breakdown: normalizeBreakdown(input?.breakdown),
})

const normalizeEmployeeCommissionOrder = (input: any): EmployeeCommissionOrder => ({
  order_id: input?.order_id ?? input?.orderId ?? null,
  order_detail_id: input?.order_detail_id ?? input?.orderDetailId ?? null,
  order_code: input?.order_code ?? input?.orderCode ?? "",
  transaction_date: input?.transaction_date ?? input?.transactionDate ?? "",
  customer_id: input?.customer_id ?? input?.customerId ?? null,
  customer_code: input?.customer_code ?? input?.customerCode ?? null,
  customer_name: input?.customer_name ?? input?.customerName ?? "",
  customer_phone: input?.customer_phone ?? input?.customerPhone ?? null,
  branch_name: input?.branch_name ?? input?.branchName ?? "",
  order_total: toNumber(input?.order_total ?? input?.orderTotal),
  total_commission: toNumber(input?.total_commission ?? input?.totalCommission),
  product_commission: toNumber(input?.product_commission ?? input?.productCommission),
  service_commission: toNumber(input?.service_commission ?? input?.serviceCommission),
  transaction_count: toNumber(input?.transaction_count ?? input?.transactionCount),
  payment_status: input?.payment_status ?? input?.paymentStatus ?? "",
  item_summary: input?.item_summary ?? input?.itemSummary ?? null,
  breakdown: normalizeBreakdown(input?.breakdown),
})

const normalizeChartPoint = (input: any): CommissionChartDataPoint => ({
  period: input?.period ?? "",
  date: input?.date ?? "",
  total_amount: toNumber(input?.total_amount ?? input?.totalAmount),
  product_amount: toNumber(input?.product_amount ?? input?.productAmount),
  service_amount: toNumber(input?.service_amount ?? input?.serviceAmount),
})

const normalizeBranchBreakdown = (input: any): BranchCommissionBreakdown => ({
  branch_name: input?.branch_name ?? input?.branchName ?? "",
  consulting_commission: toNumber(input?.consulting_commission ?? input?.consultingCommission),
  sales_commission: toNumber(input?.sales_commission ?? input?.salesCommission),
  service_commission: toNumber(input?.service_commission ?? input?.serviceCommission),
  referral_commission: toNumber(input?.referral_commission ?? input?.referralCommission),
  total_commission: toNumber(input?.total_commission ?? input?.totalCommission),
})

export const getCommissionSummary = async (
  params?: CommissionReportParams
): Promise<CommissionSummaryResponse> => {
  const res = await api.get("/CommissionReport/summary", { params })
  const payload = res.data
  const items = payload?.items ?? payload?.Items ?? {}

  return {
    success: Boolean(payload?.success ?? payload?.isSuccess ?? true),
    items: {
      total_commission: toNumber(items?.total_commission ?? items?.totalCommission),
      product_commission: toNumber(items?.product_commission ?? items?.productCommission),
      service_commission: toNumber(items?.service_commission ?? items?.serviceCommission),
      total_employees: toNumber(items?.total_employees ?? items?.totalEmployees),
      total_change_percent: items?.total_change_percent ?? items?.totalChangePercent ?? null,
      product_change_percent: items?.product_change_percent ?? items?.productChangePercent ?? null,
      service_change_percent: items?.service_change_percent ?? items?.serviceChangePercent ?? null,
      employee_change_count: items?.employee_change_count ?? items?.employeeChangeCount ?? null,
    },
    message: payload?.message ?? payload?.errorMessage ?? "",
  }
}

export const getEmployeeCommissions = async (
  params?: CommissionReportParams
): Promise<EmployeeCommissionResponse> => {
  const res = await api.get("/CommissionReport/employees", { params })
  const payload = res.data
  const items = Array.isArray(payload?.items) ? payload.items : Array.isArray(payload?.Items) ? payload.Items : []
  const totalCount = toNumber(payload?.total_count ?? payload?.totalCount)
  const pageIndex = toNumber(payload?.page_index ?? payload?.pageIndex, params?.page_index ?? 1)
  const pageSize = toNumber(payload?.page_size ?? payload?.pageSize, params?.page_size ?? items.length ?? 1)
  const totalPages = toNumber(
    payload?.total_pages ?? payload?.totalPages,
    Math.max(1, Math.ceil(totalCount / Math.max(pageSize, 1))),
  )

  return {
    success: Boolean(payload?.success ?? payload?.isSuccess ?? true),
    items: items.map(normalizeEmployeeCommission),
    total_count: totalCount,
    page_index: pageIndex,
    page_size: pageSize,
    total_pages: totalPages,
    message: payload?.message ?? payload?.errorMessage ?? "",
  }
}

export const getCommissionChartData = async (
  params?: CommissionReportParams
): Promise<CommissionChartResponse> => {
  const res = await api.get("/CommissionReport/chart", { params })
  const payload = res.data
  const items = Array.isArray(payload?.items) ? payload.items : Array.isArray(payload?.Items) ? payload.Items : []

  return {
    success: Boolean(payload?.success ?? payload?.isSuccess ?? true),
    items: items.map(normalizeChartPoint),
    message: payload?.message ?? payload?.errorMessage ?? "",
  }
}

export const getEmployeeCommissionOrders = async (
  employeeId: number,
  params?: CommissionReportParams
): Promise<EmployeeCommissionOrderResponse> => {
  const res = await api.get(`/CommissionReport/employees/${employeeId}/orders`, { params })
  const payload = res.data
  const items = Array.isArray(payload?.items) ? payload.items : Array.isArray(payload?.Items) ? payload.Items : []

  return {
    success: Boolean(payload?.success ?? payload?.isSuccess ?? true),
    items: items.map(normalizeEmployeeCommissionOrder),
    message: payload?.message ?? payload?.errorMessage ?? "",
  }
}

export const getBranchAnalysis = async (
  params?: CommissionReportParams
): Promise<BranchAnalysisResponse> => {
  const res = await api.get("/CommissionReport/branch-analysis", { params })
  const payload = res.data
  const items = Array.isArray(payload?.items) ? payload.items : Array.isArray(payload?.Items) ? payload.Items : []

  return {
    success: Boolean(payload?.success ?? payload?.isSuccess ?? true),
    items: items.map(normalizeBranchBreakdown),
    message: payload?.message ?? payload?.errorMessage ?? "",
  }
}

export const exportCommissionReport = async (
  params?: CommissionReportParams & { format?: string }
): Promise<Blob> => {
  const res = await api.get("/CommissionReport/export", {
    params: { ...params, format: params?.format || "excel" },
    responseType: "blob",
  })
  return res.data
}
