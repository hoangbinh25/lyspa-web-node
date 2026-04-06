// enums.ts

// ---------- Enums ----------
export enum ResponseStatusCode {
  Error = -1,
  Success = 1,
}

export enum VoucherStatus {
  Inactive = 0, //Khóa thẻ
  Active = 1, //Sử dụng
  Completed = 2, //Hoàn thành
  Recall = 3, // Thu hồi
  Remove = 4, // Xóa
}

export enum OwnershipStatus {
  TrialAssigned = 0, // Thẻ được cấp thử/gán
  Purchased = 1, // Thẻ đã mua
}

export enum OverViewVouchersUsedType {
  Week = 0,
  THIS_MONTH = 1,
  NEXT_MONTH = 2,
}

export enum ValidFromPolicy {
  FromIssueDate = 0,
}

export enum CardType {
  ByUsageCount = 0,
  ByBalance = 1,
  Combo = 2,
}

export enum GenderEnum {
  Male = 0,
  Female = 1,
  Others = 2,
}

export enum ActionStatus {
  DELETED = -1,
}

export enum EnumMessage {
  ERROR = -1,
  NOT_FOUND_ACCOUNT = -2,
  NOT_FOUND_EMPLOYEE = -3,
  NOT_FOUND = -5,
}

export enum CustomerRank {
  Normal = 0,
  New = 1,
  Old = 2,
  VIP = 3,
  Loyal = 4,
}

/** Trạng thái của nhân viên */
export enum EmployeeStatus {
  Working = 0,
  Resigned = 1,
  Absence = 2,
}

export enum JobPosition {
  Employee = 0,
  Manager = 1,
  Admin = 2,
}

export enum ClientSource {
  EmployeeReferal = 0,
  CustomerReferal = 1,
  FacebookAd = 2,
}

export enum UnitOfMeasure {
  SESSION = 1,
  HOUR = 2,
  MINUTE = 3,
  TREATMENT = 4,
  PACKAGE = 5,
  TREATMENTS = 6,
  VISIT = 7,
  DAY = 8,
  WEEK = 9,
  MONTH = 10,
  GRAM = 11,
  KILOGRAM = 12,
  VISITOR = 13,
  ROOM = 14,
}

export enum VoucherType {
  Treatment = 0,
  Credit = 1,
}

export enum PaymentMethod {
  BankTransfer = 1,
  Cash = 2,
  CreditCard = 3,
  DigitalWallet = 4,
  Multiple = 5,
}

export enum TransactionStatus {
  Pending = 1,
  Completed = 2,
  Failed = 3,
  Cancelled = 4,
  Processing = 5,
}

export enum OrderStatus {
  Completed = 0,
  Processing = 1,
  Canceled = 2,
  Pending = 3,
}

export const OrderStatuses: Record<OrderStatus, string> = {
  [OrderStatus.Completed]: "Đã hoàn thành",
  [OrderStatus.Processing]: "Đang thực hiện",
  [OrderStatus.Canceled]: "Hủy",
  [OrderStatus.Pending]: "Chưa hoàn thành nợ",
};

export enum PaymentStatus {
  Completed = 0,
  Unpaid = 1,
}

export enum DebtStatus {
  Yes = 0,
  No = 1,
}

export enum OrderItemType {
  ServiceSession = 1,
  Product = 2,
  Voucher = 3,
}

// ---------- Label maps (thay cho Description/Display) ----------
export const VoucherStatusLabel: Record<VoucherStatus, string> = {
  [VoucherStatus.Inactive]: "Khóa thẻ",
  [VoucherStatus.Active]: "Sử dụng",
  [VoucherStatus.Completed]: "Hoàn thành",
  [VoucherStatus.Recall]: "Thu hồi",
  [VoucherStatus.Remove]: "Xóa",
};

export const OwnershipStatusLabel: Record<OwnershipStatus, string> = {
  [OwnershipStatus.TrialAssigned]: "Thẻ được cấp",
  [OwnershipStatus.Purchased]: "Thẻ đã mua",
};

export const OverViewVouchersUsedTypeLabel: Record<
  OverViewVouchersUsedType,
  string
> = {
  [OverViewVouchersUsedType.Week]: "Tuần này",
  [OverViewVouchersUsedType.THIS_MONTH]: "Tháng này",
  [OverViewVouchersUsedType.NEXT_MONTH]: "Tháng sau",
};

export const ValidFromPolicyLabel: Record<ValidFromPolicy, string> = {
  [ValidFromPolicy.FromIssueDate]: "Từ ngày cấp thẻ",
};

export const CardTypeLabel: Record<CardType, string> = {
  [CardType.ByUsageCount]: "Thẻ số lần",
  [CardType.ByBalance]: "Thẻ số tiền",
  [CardType.Combo]: "Thẻ combo",
};

export const GenderEnumLabel: Record<GenderEnum, string> = {
  [GenderEnum.Male]: "Nam",
  [GenderEnum.Female]: "Nữ",
  [GenderEnum.Others]: "Khác",
};

export const EnumMessageLabel: Record<EnumMessage, string> = {
  [EnumMessage.ERROR]:
    "Có lỗi xảy ra trong quá trình xử lý. Vui lòng thử lại sau.",
  [EnumMessage.NOT_FOUND_ACCOUNT]:
    "Tài khoản này chưa được cấu hình để sử dụng hệ thống HRM.",
  [EnumMessage.NOT_FOUND_EMPLOYEE]:
    "Tài khoản này không liên kết với nhân viên trên hệ thống HRM.",
  [EnumMessage.NOT_FOUND]: "Không tìm thấy dữ liệu",
};

export const CustomerRankLabel: Record<CustomerRank, string> = {
  [CustomerRank.Normal]: "Khách hàng thường",
  [CustomerRank.New]: "Khách hàng mới",
  [CustomerRank.Old]: "Khách hàng cũ",
  [CustomerRank.VIP]: "Khách hàng VIP",
  [CustomerRank.Loyal]: "Khách hàng thân thiết",
};

export const EmployeeStatusLabel: Record<EmployeeStatus, string> = {
  [EmployeeStatus.Working]: "Đang làm việc",
  [EmployeeStatus.Resigned]: "Đã nghỉ việc",
  [EmployeeStatus.Absence]: "Vắng mặt",
};

export const getEmployeeStatusLabel = (status?: number | null) => {
  if (typeof status === "number" && Object.prototype.hasOwnProperty.call(EmployeeStatusLabel, status)) {
    return EmployeeStatusLabel[status as EmployeeStatus]
  }

  return "Không xác định"
}

export const JobPositionLabel: Record<JobPosition, string> = {
  [JobPosition.Employee]: "Nhân viên",
  [JobPosition.Manager]: "Quản lý",
  [JobPosition.Admin]: "Admin",
};

export const ClientSourceLabel: Record<ClientSource, string> = {
  [ClientSource.EmployeeReferal]: "Nhân viên giới thiệu",
  [ClientSource.CustomerReferal]: "Khách hàng giới thiệu",
  [ClientSource.FacebookAd]: "Quảng cáo Facebook",
};

export const UnitOfMeasureLabel: Record<UnitOfMeasure, string> = {
  [UnitOfMeasure.SESSION]: "Phiên",
  [UnitOfMeasure.HOUR]: "Giờ",
  [UnitOfMeasure.MINUTE]: "Phút",
  [UnitOfMeasure.TREATMENT]: "Liệu trình",
  [UnitOfMeasure.PACKAGE]: "Gói",
  [UnitOfMeasure.TREATMENTS]: "Số liệu trình",
  [UnitOfMeasure.VISIT]: "Lượt",
  [UnitOfMeasure.DAY]: "Ngày",
  [UnitOfMeasure.WEEK]: "Tuần",
  [UnitOfMeasure.MONTH]: "Tháng",
  [UnitOfMeasure.GRAM]: "Gram",
  [UnitOfMeasure.KILOGRAM]: "Kilogram",
  [UnitOfMeasure.VISITOR]: "Khách",
  [UnitOfMeasure.ROOM]: "Phòng",
};

export const VoucherTypeLabel: Record<VoucherType, string> = {
  [VoucherType.Treatment]: "Thẻ số lần",
  [VoucherType.Credit]: "Thẻ tiền",
};

export const PaymentMethodLabel: Record<PaymentMethod, string> = {
  [PaymentMethod.BankTransfer]: "Chuyển khoản",
  [PaymentMethod.Cash]: "Tiền mặt",
  [PaymentMethod.CreditCard]: "Thẻ tín dụng",
  [PaymentMethod.DigitalWallet]: "Ví điện tử",
  [PaymentMethod.Multiple]: "Nhiều hình thức",
};

export const TransactionStatusLabel: Record<TransactionStatus, string> = {
  [TransactionStatus.Pending]: "Đang chờ",
  [TransactionStatus.Completed]: "Hoàn thành",
  [TransactionStatus.Failed]: "Thất bại",
  [TransactionStatus.Cancelled]: "Đã hủy",
  [TransactionStatus.Processing]: "Đang xử lý",
};

export const OrderStatusLabel: Record<OrderStatus, string> = {
  [OrderStatus.Completed]: "Đã hoàn thành",
  [OrderStatus.Processing]: "Đang thực hiện",
  [OrderStatus.Canceled]: "Hủy",
  [OrderStatus.Pending]: "Chưa hoàn thành nợ",
};

export const PaymentStatusLabel: Record<PaymentStatus, string> = {
  [PaymentStatus.Completed]: "Đã thanh toán",
  [PaymentStatus.Unpaid]: "Chưa thanh toán",
};

export const DebtStatusLabel: Record<DebtStatus, string> = {
  [DebtStatus.Yes]: "Có nợ",
  [DebtStatus.No]: "Không nợ",
};

export const OrderItemTypeLabel: Record<OrderItemType, string> = {
  [OrderItemType.ServiceSession]: "Dịch vụ",
  [OrderItemType.Product]: "Sản phẩm",
  [OrderItemType.Voucher]: "Thẻ",
};

// CommissionValueType: Phần trăm (%) hoặc Số tiền cố định (VNĐ)
export enum CommissionValueType {
  Percent = 1, // Phần trăm (%)
  FixedAmount = 2, // Số tiền cố định (VNĐ)
}

// CommissionType: Các loại hoa hồng
export enum CommissionType {
  Consulting = 1, // Hoa hồng tư vấn
  Sales = 2, // Hoa hồng bán hàng
  Service = 3, // Hoa hồng làm dịch vụ
  Referral = 4, // Hoa hồng giới thiệu khách
}

// CommissionStatus: Trạng thái hoa hồng
export enum CommissionStatus {
  Pending = 1, // Chờ duyệt
  Approved = 2, // Đã duyệt
  Paid = 3, // Đã thanh toán
  Cancelled = 4, // Đã huỷ
}

// CommissionTargetType: Loại đối tượng hoa hồng
export enum CommissionTargetType {
  Service = 1, // Dịch vụ
  Product = 2, // Sản phẩm
}

// ---------- Regex (phiên bản TS) ----------
export const Regex = {
  Email: /^([\w.\-]+)@([\w\-]+)((\.(\w){2,3})+)$/,
  PhoneNumber: /^(0[2-9][0-9]{8,9})$/,
  Password:
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
  Username:
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
} as const;

// ---------- Helpers ----------
/** Lấy nhãn từ một label map theo enum value */
export function labelOf<E extends number>(
  labels: Record<E, string>,
  value: E
): string {
  return labels[value] ?? String(value);
}

/** Trả về giá trị số của enum (tương đương Convert.ToInt32 ở C#) */
export function valueOf(e: number): number {
  return e;
}

/** Parse từ số về tên key của enum (nếu cần) */
export function enumKeyOf<T extends Record<string, number>>(
  en: T,
  value: number
): keyof T | undefined {
  const found = Object.keys(en).find((k) => en[k as keyof T] === value) as
    | keyof T
    | undefined;
  return found;
}

// ---------- Ví dụ sử dụng ----------
// labelOf(CustomerVoucherStatusLabel, CustomerVoucherStatus.Active) -> "Sử dụng"
// valueOf(CustomerVoucherStatus.Active) -> 1
// enumKeyOf(CustomerVoucherStatus, 2) -> "Completed"
