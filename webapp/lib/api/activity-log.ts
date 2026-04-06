import { api } from ".";

export enum ActivityType {
  Payment = 1,
  OrderCreated = 2,
  OrderCancelled = 3,
  CustomerRegistered = 4,
  ServiceCompleted = 5,
  Create = 6,
  Update = 7,
  Delete = 8,
  Other = 99,
}

export type IconColor = "green" | "blue" | "red" | "gray";

export const ActivityTypeLabels: Record<ActivityType, string> = {
  [ActivityType.Payment]: "Thanh toán",
  [ActivityType.OrderCreated]: "Tạo đơn hàng",
  [ActivityType.OrderCancelled]: "Hủy đơn hàng",
  [ActivityType.CustomerRegistered]: "Khách hàng đăng ký",
  [ActivityType.ServiceCompleted]: "Hoàn thành đơn hàng",
  [ActivityType.Create]: "Tạo mới",
  [ActivityType.Update]: "Cập nhật",
  [ActivityType.Delete]: "Xóa",
  [ActivityType.Other]: "Khác",
};

export const IconColorMap: Record<IconColor, string> = {
  green: "#10b981",
  blue: "#3b82f6",
  red: "#ef4444",
  gray: "#6b7280",
};

export const ActivityTypeColors: Record<ActivityType, string> = {
  [ActivityType.Payment]: "#f59e0b",
  [ActivityType.OrderCreated]: "#10b981",
  [ActivityType.OrderCancelled]: "#ef4444",
  [ActivityType.CustomerRegistered]: "#8b5cf6",
  [ActivityType.ServiceCompleted]: "#10b981",
  [ActivityType.Create]: "#10b981",
  [ActivityType.Update]: "#3b82f6",
  [ActivityType.Delete]: "#ef4444",
  [ActivityType.Other]: "#6b7280",
};

// Bảng dịch tên entity sang tiếng Việt
export const EntityNameMap: Record<string, string> = {
  Auth: "xác thực",
  Order: "đơn hàng",
  OrderAdjustment: "điều chỉnh đơn hàng",
  Customer: "khách hàng",
  Product: "sản phẩm",
  Service: "dịch vụ",
  Employee: "nhân viên",
  Branch: "chi nhánh",
  Voucher: "phiếu giảm giá",
  CustomerVoucher: "thẻ khách hàng",
  Payment: "thanh toán",
  Stock: "kho hàng",
  Category: "danh mục",
  Supplier: "nhà cung cấp",
  Room: "phòng",
  Booking: "đặt phòng",
  Invoice: "hóa đơn",
  Report: "báo cáo",
  User: "người dùng",
  Role: "vai trò",
  Permission: "quyền hạn",
  Setting: "cài đặt",
  Notification: "thông báo",
  Commission: "hoa hồng",
  Promotion: "khuyến mãi",
  Discount: "giảm giá",
  Tax: "thuế",
  Fee: "phí",
  Warehouse: "kho",
  Inventory: "tồn kho",
  Transaction: "giao dịch",
  Account: "tài khoản",
  Authentication: "xác thực",
};

export interface IActivityLogItem {
  id: number;
  type: ActivityType;
  title: string;
  entityTypeName?: string | null;
  relatedId?: number;
  relatedEntityType?: string;
  iconColor: IconColor;
  iconColorHex?: string | null;
  createdBy: string;
  createdDate: string;
  data?: string;
  httpMethod?: string;
  requestPath?: string;
  actionName?: string;
  actionSummary?: string | null;
  detailSummary?: string | null;
  orderCode?: string | null;
  branchName?: string | null;
  customerName?: string | null;
  employeeName?: string | null;
  productName?: string | null;
}

export interface IActivityLogParams {
  pageIndex?: number;
  pageSize?: number;
  fromDate?: string;
  toDate?: string;
  type?: ActivityType;
  types?: ActivityType[];
  createdBy?: string;
  relatedId?: number;
  relatedEntityType?: string;
}

export interface IActivityLogResponse {
  items: IActivityLogItem[];
  pageIndex: number;
  totalPages: number;
  totalCount: number;
  isSuccess: boolean;
  errorMessage?: string;
}

export const getActivityLogs = async (
  params: IActivityLogParams = {}
): Promise<IActivityLogResponse> => {
  const response = await api.get("/activitylog", { params });

  // Transform snake_case response to camelCase
  const data = response.data;

  // Helper function to determine iconColor based on type and HTTP method
  const determineIconColor = (
    type: ActivityType,
    httpMethod?: string,
    iconColor?: string | null
  ): IconColor => {
    // If backend provides iconColor, use it
    if (iconColor && ["green", "blue", "red", "gray"].includes(iconColor)) {
      return iconColor as IconColor;
    }

    // Fallback based on ActivityType
    if (type === ActivityType.OrderCreated || type === ActivityType.Create) {
      return "green";
    }
    if (type === ActivityType.Update || type === ActivityType.ServiceCompleted) {
      return "blue";
    }
    if (type === ActivityType.OrderCancelled || type === ActivityType.Delete) {
      return "red";
    }

    // Fallback based on HTTP method
    if (httpMethod === "POST") return "green";
    if (httpMethod === "PUT" || httpMethod === "PATCH") return "blue";
    if (httpMethod === "DELETE") return "red";

    return "gray";
  };

  const transformedItems: IActivityLogItem[] = (data.items || []).map(
    (item: any) => ({
      id: item.id,
      type: item.type,
      title: item.title,
      entityTypeName: item.entity_type_name,
      relatedId: item.related_id,
      relatedEntityType: item.related_entity_type,
      iconColor: determineIconColor(
        item.type,
        item.http_method,
        item.icon_color
      ),
      iconColorHex:
        typeof item.icon_color === "string" && item.icon_color.startsWith("#")
          ? item.icon_color
          : null,
      createdBy: item.created_by,
      createdDate: item.created_date,
      data: item.data,
      httpMethod: item.http_method,
      requestPath: item.request_path,
      actionName: item.action_name,
      actionSummary: item.action_summary,
      detailSummary: item.detail_summary,
      orderCode: item.order_code,
      branchName: item.branch_name,
      customerName: item.customer_name,
      employeeName: item.employee_name,
      productName: item.product_name,
    })
  );

  return {
    items: transformedItems,
    pageIndex: data.page_index || 1,
    totalPages: data.total_pages || 1,
    totalCount: data.total_count || 0,
    isSuccess: data.is_success !== false,
    errorMessage: data.error_message,
  };
};

export const getActivityTypeOptions = () => [
  { value: ActivityType.Payment, label: "Thanh toán" },
  { value: ActivityType.OrderCreated, label: "Tạo đơn hàng" },
  { value: ActivityType.OrderCancelled, label: "Hủy đơn hàng" },
  { value: ActivityType.CustomerRegistered, label: "Khách hàng đăng ký" },
  { value: ActivityType.ServiceCompleted, label: "Hoàn thành đơn hàng" },
  { value: ActivityType.Create, label: "Tạo mới" },
  { value: ActivityType.Update, label: "Cập nhật" },
  { value: ActivityType.Delete, label: "Xóa" },
  { value: ActivityType.Other, label: "Khác" },
];

// Helper function để dịch entity type
export const translateEntityType = (entityType?: string): string => {
  if (!entityType) return "";
  return EntityNameMap[entityType] || "dữ liệu";
};

const activityTextReplacements: Array<[RegExp, string]> = [
  [/Voucher adjustment skipped/gi, "Bỏ qua cập nhật quyền lợi thẻ"],
  [/Voucher adjusted/gi, "Đã cập nhật quyền lợi thẻ"],
  [/Approve điều chỉnh đơn/gi, "Duyệt điều chỉnh đơn"],
  [/Reject điều chỉnh đơn/gi, "Từ chối điều chỉnh đơn"],
  [/\bActive\b/gi, "đang hoạt động"],
  [/\bCompleted\b/gi, "đã hoàn thành"],
  [/\bExpired\b/gi, "đã hết hạn"],
  [/\bApproved\b/gi, "đã duyệt"],
  [/\bRejected\b/gi, "đã từ chối"],
  [/\bVoucher\b/gi, "thẻ"],
  [/\bStock\b/gi, "kho"],
];

export const sanitizeActivityText = (text?: string | null): string => {
  if (!text) return "";

  let normalized = text.trim();
  for (const [pattern, replacement] of activityTextReplacements) {
    normalized = normalized.replace(pattern, replacement);
  }

  normalized = normalized.replace(/\s{2,}/g, " ").trim();
  return normalized;
};

export const getDisplayActivityTitle = (log: IActivityLogItem): string => {
  return (
    sanitizeActivityText(log.actionSummary) ||
    sanitizeActivityText(log.title) ||
    ActivityTypeLabels[log.type] ||
    "Thao tác"
  );
};

export const getDisplayActivityAction = (log: IActivityLogItem): string => {
  return (
    sanitizeActivityText(log.actionSummary) ||
    sanitizeActivityText(log.title) ||
    ActivityTypeLabels[log.type] ||
    "Thao tác"
  );
};

type ActivityTargetEntity =
  | "order"
  | "customer"
  | "product"
  | "service"
  | "voucher"
  | "customerVoucher"
  | "stock"
  | "employee"
  | "branch"
  | "category"
  | "supplier"
  | "promotion";

const activityEntityAliases: Record<ActivityTargetEntity, string[]> = {
  order: ["order", "orders", "invoice", "invoices", "payment", "payments", "orderadjustment", "orderadjustments"],
  customer: ["customer", "customers"],
  product: ["product", "products"],
  service: ["service", "services"],
  voucher: ["voucher", "vouchers"],
  customerVoucher: ["customervoucher", "customervouchers", "card", "cards", "usedvoucher", "usedvouchers"],
  stock: ["stock", "stocks", "warehouse", "warehouses", "inventory", "inventories"],
  employee: ["employee", "employees", "user", "users", "account", "accounts"],
  branch: ["branch", "branches"],
  category: ["category", "categories"],
  supplier: ["supplier", "suppliers"],
  promotion: ["promotion", "promotions", "discount", "discounts"],
};

const activityTargetLabels: Record<ActivityTargetEntity, string> = {
  order: "đơn hàng",
  customer: "khách hàng",
  product: "sản phẩm",
  service: "dịch vụ",
  voucher: "loại thẻ",
  customerVoucher: "thẻ",
  stock: "kho",
  employee: "nhân viên",
  branch: "chi nhánh",
  category: "danh mục",
  supplier: "nhà cung cấp",
  promotion: "khuyến mãi",
};

const normalizeEntityTypeToken = (value?: string | null): string => {
  if (!value) return "";
  return value.trim().toLowerCase().replace(/[^a-z]/g, "");
};

const resolveActivityTargetEntity = (value?: string | null): ActivityTargetEntity | null => {
  const normalized = normalizeEntityTypeToken(value);
  if (!normalized) return null;

  for (const [entity, aliases] of Object.entries(activityEntityAliases) as Array<
    [ActivityTargetEntity, string[]]
  >) {
    if (aliases.includes(normalized)) {
      return entity;
    }
  }

  return null;
};

const inferRelatedIdFromRequestPath = (requestPath?: string): number | null => {
  if (!requestPath) return null;

  const matches = requestPath.match(/\/(\d+)(?:\/)?(?:\?.*)?$/);
  if (!matches) return null;

  const parsed = Number(matches[1]);
  return Number.isFinite(parsed) ? parsed : null;
};

const inferEntityTypeFromRequestPath = (requestPath?: string): ActivityTargetEntity | null => {
  if (!requestPath) return null;

  const cleaned = requestPath.split("?")[0];
  const segments = cleaned.split("/").filter(Boolean);
  const apiIndex = segments.findIndex((segment) => segment.toLowerCase() === "api");
  const rawEntitySegment = apiIndex >= 0 ? segments[apiIndex + 1] : segments[0];

  return resolveActivityTargetEntity(rawEntitySegment);
};

const resolveActivityLogTarget = (
  log: IActivityLogItem
): { entity: ActivityTargetEntity; id: number } | null => {
  const explicitEntity =
    resolveActivityTargetEntity(log.relatedEntityType) ||
    resolveActivityTargetEntity(log.entityTypeName);
  const explicitId =
    typeof log.relatedId === "number" && Number.isFinite(log.relatedId)
      ? log.relatedId
      : null;

  if (explicitEntity && explicitId) {
    return { entity: explicitEntity, id: explicitId };
  }

  const requestEntity = inferEntityTypeFromRequestPath(log.requestPath);
  const requestId = inferRelatedIdFromRequestPath(log.requestPath);
  if (requestEntity && requestId) {
    return { entity: requestEntity, id: requestId };
  }

  return null;
};

export const getActivityLogHref = (log: IActivityLogItem): string | null => {
  const target = resolveActivityLogTarget(log);
  if (!target) return null;

  switch (target.entity) {
    case "order":
      return `/orders/${target.id}/edit`;
    case "customer":
      return `/customers?customerId=${target.id}`;
    case "product":
      return `/products/${target.id}`;
    case "service":
      return `/services/${target.id}`;
    case "voucher":
      return `/cards?voucherId=${target.id}`;
    case "customerVoucher":
      return `/cards?customerVoucherId=${target.id}`;
    case "stock":
      return `/warehouse?stockId=${target.id}`;
    case "employee":
      return `/employees/${target.id}`;
    case "branch":
      return `/branches?branchId=${target.id}`;
    case "category":
      return `/categories?categoryId=${target.id}`;
    case "supplier":
      return `/suppliers?supplierId=${target.id}`;
    case "promotion":
      return `/promotions?promotionId=${target.id}`;
    default:
      return null;
  }
};

export const getActivityLogTargetLabel = (log: IActivityLogItem): string => {
  const target = resolveActivityLogTarget(log);
  if (!target) {
    return translateEntityType(log.relatedEntityType || log.entityTypeName || undefined);
  }

  return activityTargetLabels[target.entity];
};
