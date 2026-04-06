import { api } from "./index";

const PATH = "/revenue-dashboard"

export interface IListResult<T> {
  statusCode: number;
  items: T[];
  totalCount: number;
}

export interface IDataResult<T> {
  isSuccess: boolean;
  statusCode: number;
  items: T;
}

export interface IBranchRevenue {
  branchId: number;
  branchName: string;
  revenue: number;
  orderCount: number;
}

// Revenue Target Interface
export interface IRevenueTarget {
  id: number;
  deadline: string;
  targetAmount: number;
  currentRevenue: number;
  completionPercent: number;
  note: string | null;
  isActive: boolean;
}

// Revenue Metrics Interface
export interface IRevenueMetrics {
  totalRevenue: number;
  totalRevenueChangePercent: number | null;
  totalRevenueIsIncrease: boolean;
  totalCustomers: number;
  totalCustomersChangePercent: number | null;
  totalCustomersIsIncrease: boolean;
  totalOrders: number;
  totalOrdersChangePercent: number | null;
  totalOrdersIsIncrease: boolean;
  totalVouchers: number;
  totalVouchersChangePercent: number | null;
  totalVouchersIsIncrease: boolean;
}

// Revenue Overview Interface
export interface IRevenueOverview {
  currentRevenue: number;
  totalRevenueYear: number;
  changePercent: number | null;
  isIncrease: boolean;
  targetAmount: number;
  remainingAmount: number;
  completionPercent: number;
  deadline: string | null;
  daysRemaining: number | null;
}

// Interface for creating revenue target
export interface ICreateRevenueTarget {
  deadline: string;
  targetAmount: number;
  note: string;
}

export interface IRevenueOverviewParams {
  branchId?: number;
  period?: "month" | "week" | "year";
}

export interface IRecentActivity {
  id: number;
  time: string;
  title: string;
  iconColor: string;
  type: number;
  createdDate: string;
}

export interface ITopService {
  rank: number;
  serviceId: number;
  serviceName: string;
  totalSold: number;
  totalRevenue: number;
  percentage: number;
}

export interface ITopProduct {
  rank: number;
  productId: number;
  productName: string;
  totalSold: number;
  totalRevenue: number;
  percentage: number;
}

export interface IRevenueEmployeeReportParams {
  branch_id?: number;
  from_date?: string;
  to_date?: string;
}

export interface IRevenueEmployeeReportRow {
  employee_id: number;
  employee_name: string;
  service_count: number;
  service_revenue: number;
  product_count: number;
  product_revenue: number;
  voucher_count: number;
  voucher_revenue: number;
  consulting_count: number;
  consulting_revenue: number;
  total_revenue: number;
}

export interface IRevenueEmployeeDetailItem {
  order_item_id: number;
  order_detail_id: number;
  order_id: number;
  order_code: string;
  transaction_date: string;
  customer_id?: number | null;
  customer_name: string;
  customer_phone?: string | null;
  branch_name: string;
  item_name: string;
  item_type_text: string;
  role_text: string;
  qty: number;
  revenue: number;
}

export interface IRevenueEmployeeDetail {
  employee_id: number;
  employee_name: string;
  service_count: number;
  service_revenue: number;
  product_count: number;
  product_revenue: number;
  voucher_count: number;
  voucher_revenue: number;
  consulting_count: number;
  consulting_revenue: number;
  total_revenue: number;
  items: IRevenueEmployeeDetailItem[];
}

const toNumber = (value: unknown, fallback = 0) => {
  const parsed = Number(value)
  return Number.isNaN(parsed) ? fallback : parsed
}

const normalizeOverview = (input: any): IRevenueOverview => ({
  currentRevenue: toNumber(input?.currentRevenue ?? input?.current_revenue),
  totalRevenueYear: toNumber(input?.totalRevenueYear ?? input?.total_revenue_year),
  changePercent:
    input?.changePercent ?? input?.change_percent ?? null,
  isIncrease: Boolean(input?.isIncrease ?? input?.is_increase),
  targetAmount: toNumber(input?.targetAmount ?? input?.target_amount),
  remainingAmount: toNumber(input?.remainingAmount ?? input?.remaining_amount),
  completionPercent: toNumber(input?.completionPercent ?? input?.completion_percent),
  deadline: input?.deadline ?? null,
  daysRemaining:
    input?.daysRemaining ?? input?.days_remaining ?? null,
})

const normalizeMetrics = (input: any): IRevenueMetrics => ({
  totalRevenue: toNumber(input?.totalRevenue ?? input?.total_revenue),
  totalRevenueChangePercent:
    input?.totalRevenueChangePercent ?? input?.total_revenue_change_percent ?? null,
  totalRevenueIsIncrease: Boolean(
    input?.totalRevenueIsIncrease ?? input?.total_revenue_is_increase,
  ),
  totalCustomers: toNumber(input?.totalCustomers ?? input?.total_customers),
  totalCustomersChangePercent:
    input?.totalCustomersChangePercent ?? input?.total_customers_change_percent ?? null,
  totalCustomersIsIncrease: Boolean(
    input?.totalCustomersIsIncrease ?? input?.total_customers_is_increase,
  ),
  totalOrders: toNumber(input?.totalOrders ?? input?.total_orders),
  totalOrdersChangePercent:
    input?.totalOrdersChangePercent ?? input?.total_orders_change_percent ?? null,
  totalOrdersIsIncrease: Boolean(
    input?.totalOrdersIsIncrease ?? input?.total_orders_is_increase,
  ),
  totalVouchers: toNumber(input?.totalVouchers ?? input?.total_vouchers),
  totalVouchersChangePercent:
    input?.totalVouchersChangePercent ?? input?.total_vouchers_change_percent ?? null,
  totalVouchersIsIncrease: Boolean(
    input?.totalVouchersIsIncrease ?? input?.total_vouchers_is_increase,
  ),
})

const normalizeTarget = (input: any): IRevenueTarget => ({
  id: toNumber(input?.id),
  deadline: input?.deadline ?? "",
  targetAmount: toNumber(input?.targetAmount ?? input?.target_amount),
  currentRevenue: toNumber(input?.currentRevenue ?? input?.current_revenue),
  completionPercent: toNumber(input?.completionPercent ?? input?.completion_percent),
  note: input?.note ?? null,
  isActive: Boolean(input?.isActive ?? input?.is_active),
})

const normalizeBranch = (input: any): IBranchRevenue => ({
  branchId: toNumber(input?.branchId ?? input?.branch_id),
  branchName: input?.branchName ?? input?.branch_name ?? "",
  revenue: toNumber(input?.revenue),
  orderCount: toNumber(input?.orderCount ?? input?.order_count),
})

const normalizeActivity = (input: any): IRecentActivity => ({
  id: toNumber(input?.id),
  time: input?.time ?? "",
  title: input?.title ?? "",
  iconColor: input?.iconColor ?? input?.icon_color ?? "",
  type: toNumber(input?.type),
  createdDate: input?.createdDate ?? input?.created_date ?? "",
})

const normalizeTopService = (input: any): ITopService => ({
  rank: toNumber(input?.rank),
  serviceId: toNumber(input?.serviceId ?? input?.service_id),
  serviceName: input?.serviceName ?? input?.service_name ?? "",
  totalSold: toNumber(input?.totalSold ?? input?.total_sold),
  totalRevenue: toNumber(input?.totalRevenue ?? input?.total_revenue),
  percentage: toNumber(input?.percentage),
})

const normalizeTopProduct = (input: any): ITopProduct => ({
  rank: toNumber(input?.rank),
  productId: toNumber(input?.productId ?? input?.product_id),
  productName: input?.productName ?? input?.product_name ?? "",
  totalSold: toNumber(input?.totalSold ?? input?.total_sold),
  totalRevenue: toNumber(input?.totalRevenue ?? input?.total_revenue),
  percentage: toNumber(input?.percentage),
})

const normalizeEmployeeRevenueRow = (input: any): IRevenueEmployeeReportRow => ({
  employee_id: toNumber(input?.employeeId ?? input?.employee_id),
  employee_name: input?.employeeName ?? input?.employee_name ?? "",
  service_count: toNumber(input?.serviceCount ?? input?.service_count),
  service_revenue: toNumber(input?.serviceRevenue ?? input?.service_revenue),
  product_count: toNumber(input?.productCount ?? input?.product_count),
  product_revenue: toNumber(input?.productRevenue ?? input?.product_revenue),
  voucher_count: toNumber(input?.voucherCount ?? input?.voucher_count),
  voucher_revenue: toNumber(input?.voucherRevenue ?? input?.voucher_revenue),
  consulting_count: toNumber(input?.consultingCount ?? input?.consulting_count),
  consulting_revenue: toNumber(input?.consultingRevenue ?? input?.consulting_revenue),
  total_revenue: toNumber(input?.totalRevenue ?? input?.total_revenue),
})

const normalizeEmployeeRevenueDetailItem = (input: any): IRevenueEmployeeDetailItem => ({
  order_item_id: toNumber(input?.orderItemId ?? input?.order_item_id),
  order_detail_id: toNumber(input?.orderDetailId ?? input?.order_detail_id),
  order_id: toNumber(input?.orderId ?? input?.order_id),
  order_code: input?.orderCode ?? input?.order_code ?? "",
  transaction_date: input?.transactionDate ?? input?.transaction_date ?? "",
  customer_id: input?.customerId ?? input?.customer_id ?? null,
  customer_name: input?.customerName ?? input?.customer_name ?? "Khách lẻ",
  customer_phone: input?.customerPhone ?? input?.customer_phone ?? null,
  branch_name: input?.branchName ?? input?.branch_name ?? "",
  item_name: input?.itemName ?? input?.item_name ?? "",
  item_type_text: input?.itemTypeText ?? input?.item_type_text ?? "",
  role_text: input?.roleText ?? input?.role_text ?? "",
  qty: toNumber(input?.qty),
  revenue: toNumber(input?.revenue),
})

const normalizeEmployeeRevenueDetail = (input: any): IRevenueEmployeeDetail => ({
  employee_id: toNumber(input?.employeeId ?? input?.employee_id),
  employee_name: input?.employeeName ?? input?.employee_name ?? "",
  service_count: toNumber(input?.serviceCount ?? input?.service_count),
  service_revenue: toNumber(input?.serviceRevenue ?? input?.service_revenue),
  product_count: toNumber(input?.productCount ?? input?.product_count),
  product_revenue: toNumber(input?.productRevenue ?? input?.product_revenue),
  voucher_count: toNumber(input?.voucherCount ?? input?.voucher_count),
  voucher_revenue: toNumber(input?.voucherRevenue ?? input?.voucher_revenue),
  consulting_count: toNumber(input?.consultingCount ?? input?.consulting_count),
  consulting_revenue: toNumber(input?.consultingRevenue ?? input?.consulting_revenue),
  total_revenue: toNumber(input?.totalRevenue ?? input?.total_revenue),
  items: Array.isArray(input?.items) ? input.items.map(normalizeEmployeeRevenueDetailItem) : [],
})

export const getTopBranches = async (topN: number = 10): Promise<IBranchRevenue[]> => {
  const response = await api.get<IListResult<IBranchRevenue>>(
    `${PATH}/branches`,
    { params: { topN } }
  );
  return (response.data.items || []).map(normalizeBranch);
};

// Get Revenue Target
export const getRevenueTarget = async (): Promise<IRevenueTarget> => {
  const response = await api.get<IDataResult<IRevenueTarget>>(`${PATH}/target`);
  return response.data.items ? normalizeTarget(response.data.items) : normalizeTarget({});
};

// Get Revenue Metrics
export const getRevenueMetrics = async (): Promise<IRevenueMetrics> => {
  const response = await api.get<IDataResult<IRevenueMetrics>>(`${PATH}/metrics`);
  return normalizeMetrics(response.data.items || {});
};

// Get Revenue Overview
export const getRevenueOverview = async (
  params?: IRevenueOverviewParams,
): Promise<IRevenueOverview> => {
  const response = await api.get<IDataResult<IRevenueOverview>>(`${PATH}/overview`, {
    params,
  });
  return normalizeOverview(response.data.items || {});
};

// Function to create/update revenue target
export const createRevenueTarget = async (data: ICreateRevenueTarget): Promise<IRevenueTarget> => {
  const response = await api.post<IDataResult<IRevenueTarget>>(`${PATH}/target`, {
    deadline: data.deadline,
    target_amount: data.targetAmount,
    note: data.note,
  });
  return response.data.items ? normalizeTarget(response.data.items) : normalizeTarget({});
};

export const getRecentActivities = async (count: number = 20): Promise<IRecentActivity[]> => {
  const response = await api.get<IListResult<IRecentActivity>>(
    `${PATH}/recent-activities`,
    { params: { count } }
  );
  return (response.data.items || []).map(normalizeActivity);
};

export const getTopServices = async (topN: number = 10): Promise<ITopService[]> => {
  const response = await api.get<IListResult<ITopService>>(`${PATH}/top-services`, { params: { topN } });
  return (response.data.items || []).map(normalizeTopService);
};

export const getTopProducts = async (topN: number = 10): Promise<ITopProduct[]> => {
  const response = await api.get<IListResult<ITopProduct>>(`${PATH}/top-products`, { params: { topN } });
  return (response.data.items || []).map(normalizeTopProduct);
};

export const getEmployeeRevenueReport = async (
  params?: IRevenueEmployeeReportParams,
): Promise<IRevenueEmployeeReportRow[]> => {
  const response = await api.get<IListResult<IRevenueEmployeeReportRow>>(
    `${PATH}/employee-revenues`,
    { params },
  );
  return (response.data.items || []).map(normalizeEmployeeRevenueRow);
};

export const getEmployeeRevenueDetail = async (
  employeeId: number,
  params?: IRevenueEmployeeReportParams,
): Promise<IRevenueEmployeeDetail> => {
  const response = await api.get<IDataResult<IRevenueEmployeeDetail>>(
    `${PATH}/employee-revenues/${employeeId}/detail`,
    { params },
  )

  return normalizeEmployeeRevenueDetail(response.data.items || {})
}
