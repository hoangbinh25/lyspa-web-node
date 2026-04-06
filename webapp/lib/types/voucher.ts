// Enum placeholders (cần định nghĩa cụ thể)
export enum CardType {
  ByUsageCount = 0,
  ByAmount = 1,
  Combo = 2,
}

export enum ComboItemType {
  Service = 0,
  Product = 1,
  Voucher = 2,
}

export const CardTypeOptions = [
  { value: CardType.ByUsageCount, label: "Thẻ số lần" },
  { value: CardType.ByAmount, label: "Thẻ tiền" },
  { value: CardType.Combo, label: "Thẻ Combo" },
];

export const VOUCHER_UNLIMITED_DURATION_LABEL = "Vô thời hạn";

export enum VoucherStatus {
  Inactive = 0, //Khóa thẻ
  Active = 1, //Sử dụng
  Completed = 2, //Hoàn thành
  Recall = 3, // Thu hồi
  Remove = 4, // Xóa
}

// Interface chính
export interface IVoucherCard {
  // Tên thẻ (bắt buộc)
  name: string;

  // Tên tiếng Anh
  english_name?: string;

  // Mã thẻ
  code?: string;

  // Mô tả chức năng thẻ
  description?: string;

  // Giá bán thẻ
  price: number;

  // Cho phép sửa giá & số lần khi thanh toán
  allow_edit_on_checkout: boolean;

  // Màu thẻ – lưu mã HEX (ví dụ: #1677ff)
  color_hex?: string;

  // Loại thẻ: Thẻ số lần  / Thẻ tiền / Thẻ Combo
  type: CardType;

  // Số lần sử dụng (khi là Thẻ số lần ). Để null nếu "Không giới hạn"
  usage_count?: number | null;

  // Số tiền (khi là Thẻ tiền)
  amount?: number | null;

  // Không giới hạn số lần
  unlimited_usage: boolean;

  // Thời hạn thẻ (tính từ ngày cấp thẻ + X tháng + Y ngày)
  valid_from: number;
  months?: number | null;
  days?: number | null;

  // Thời gian thực hiện 1 lần dịch vụ (ví dụ 30 phút)
  service_duration_per_use: string;
  // Gợi ý: dùng string ISO "PT30M" hoặc số phút tuỳ bạn chuẩn hoá

  // Cấu hình tính hoa hồng nhân viên
  // Giá trị 1 lần làm dịch vụ (để tính hoa hồng)
  unit_service_value: number;

  // Tự động tính unit_service_value = price / usage_count (khi là Thẻ số lần )
  auto_calc_unit_value_from_price_and_usage: boolean;

  // Tự động giảm hoa hồng theo tỉ lệ giảm giá khi bán thẻ
  reduce_commission_proportionally_when_discounted: boolean;

  // Tuỳ chọn hiển thị (nếu hệ thống có dùng)
  is_display_in_cashier?: boolean | null;

  services?: IServiceCombo[] | null;
  combo_items?: IServiceCombo[] | null;
}

const normalizeDurationUnit = (value: number | null | undefined): number => {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, Math.floor(value));
};

export const formatVoucherDuration = (
  months?: number | null,
  days?: number | null,
): string => {
  const normalizedMonths = normalizeDurationUnit(months);
  const normalizedDays = normalizeDurationUnit(days);

  if (normalizedMonths === 0 && normalizedDays === 0) {
    return VOUCHER_UNLIMITED_DURATION_LABEL;
  }

  const parts: string[] = [];

  if (normalizedMonths > 0) {
    parts.push(`${normalizedMonths} tháng`);
  }

  if (normalizedDays > 0) {
    parts.push(`${normalizedDays} ngày`);
  }

  return parts.join(" ");
};

export interface IServiceCombo {
  id: number;
  item_type?: ComboItemType | null;
  item_type_name?: string | null;
  item_ref_id?: number | null;
  item_name?: string | null;
  quantity: number;
  initial_quantity?: number | null;
  remaining_quantity?: number | null;
  unit_price: number;
  note: string;
  service_name: string;
}

export const getComboItemType = (item: IServiceCombo): ComboItemType =>
  item.item_type ?? ComboItemType.Service;

export const getComboItemRefId = (item: IServiceCombo): number =>
  item.item_ref_id ?? item.id;

export const getComboItemKey = (item: IServiceCombo): string =>
  `${getComboItemType(item)}-${getComboItemRefId(item)}`;

export const getComboItemTypeLabel = (item: IServiceCombo): string => {
  if (item.item_type_name) return item.item_type_name;

  switch (getComboItemType(item)) {
    case ComboItemType.Product:
      return "Sản phẩm";
    case ComboItemType.Voucher:
      return "Thẻ dịch vụ";
    default:
      return "Dịch vụ";
  }
};

export const getComboItemName = (item: IServiceCombo): string =>
  item.item_name || item.service_name || `${getComboItemTypeLabel(item)} #${getComboItemRefId(item)}`;

const firstNumber = (...values: Array<number | null | undefined>): number | null => {
  const match = values.find((value) => typeof value === "number" && Number.isFinite(value));
  return typeof match === "number" ? match : null;
};

const firstString = (...values: Array<string | null | undefined>): string | null => {
  const match = values.find((value) => typeof value === "string" && value.trim().length > 0);
  return typeof match === "string" ? match : null;
};

const mergeComboItem = (current: IServiceCombo, incoming: IServiceCombo): IServiceCombo => ({
  ...incoming,
  ...current,
  id: getComboItemRefId(current),
  item_ref_id: getComboItemRefId(current),
  item_type: current.item_type ?? incoming.item_type,
  item_type_name: firstString(current.item_type_name, incoming.item_type_name) ?? undefined,
  item_name: firstString(current.item_name, incoming.item_name) ?? undefined,
  service_name: firstString(current.service_name, incoming.service_name) ?? "",
  quantity: firstNumber(current.quantity, incoming.quantity) ?? 0,
  initial_quantity:
    firstNumber(
      current.initial_quantity,
      incoming.initial_quantity,
      current.quantity,
      incoming.quantity,
    ) ?? undefined,
  remaining_quantity:
    firstNumber(
      current.remaining_quantity,
      incoming.remaining_quantity,
      current.quantity,
      incoming.quantity,
    ) ?? undefined,
  unit_price: firstNumber(current.unit_price, incoming.unit_price) ?? 0,
  note: firstString(current.note, incoming.note) ?? "",
});

export const normalizeComboItems = (
  ...sources: Array<IServiceCombo[] | null | undefined>
): IServiceCombo[] => {
  const mergedItems = new Map<string, IServiceCombo>();

  sources.forEach((source) => {
    (source || []).forEach((item) => {
      const key = getComboItemKey(item);
      const current = mergedItems.get(key);
      mergedItems.set(
        key,
        current ? mergeComboItem(current, item) : mergeComboItem(item, item),
      );
    });
  });

  return Array.from(mergedItems.values());
};

export const getServiceComboItems = (
  ...sources: Array<IServiceCombo[] | null | undefined>
): IServiceCombo[] =>
  normalizeComboItems(...sources).filter(
    (item) => getComboItemType(item) === ComboItemType.Service,
  );

export const getComboItemTotalQuantity = (item: IServiceCombo): number =>
  item.initial_quantity ?? item.quantity ?? 0;

export const getComboItemRemainingQuantity = (item: IServiceCombo): number =>
  item.remaining_quantity ?? item.quantity ?? getComboItemTotalQuantity(item);

export const getComboSummary = (
  ...sources: Array<IServiceCombo[] | null | undefined>
) => {
  const items = normalizeComboItems(...sources);

  return items.reduce(
    (acc, item) => {
      acc.totalItems += 1;
      acc.totalQuantity += getComboItemTotalQuantity(item);
      acc.remainingQuantity += getComboItemRemainingQuantity(item);
      if (getComboItemRemainingQuantity(item) > 0) {
        acc.remainingItems += 1;
      }
      return acc;
    },
    {
      totalItems: 0,
      remainingItems: 0,
      totalQuantity: 0,
      remainingQuantity: 0,
    },
  );
};

type VoucherUsageLike = {
  used_uses?: number | null;
  usedUses?: number | null;
  initial_uses?: number | null;
  initialUses?: number | null;
  number_uses?: number | null;
  numberUses?: number | null;
  usage_count?: number | null;
  usageCount?: number | null;
  remaining_uses?: number | null;
  remainingUses?: number | null;
  remaining_use?: number | null;
  remain_uses?: number | null;
  remaining?: number | null;
  remaining_count?: number | null;
  total_uses?: number | null;
  totalUses?: number | null;
};

type VoucherBalanceLike = {
  initial_balance?: number | null;
  initial_used_amount?: number | null;
  remaining_balance?: number | null;
  amount?: number | null;
  price?: number | null;
  sale_price?: number | null;
};

type VoucherAvailabilityLike = {
  expire_at?: string | null;
  expireAt?: string | null;
  status?: number | null;
};

export const getVoucherInitialUses = (voucher: VoucherUsageLike): number => {
  const explicitInitialUses = firstNumber(
    voucher.initial_uses,
    voucher.initialUses,
    voucher.number_uses,
    voucher.numberUses,
    voucher.total_uses,
    voucher.totalUses,
  );

  if (explicitInitialUses !== null) {
    return explicitInitialUses;
  }

  const explicitRemainingUses = firstNumber(
    voucher.remaining_uses,
    voucher.remainingUses,
    voucher.remaining_use,
    voucher.remain_uses,
    voucher.remaining,
    voucher.remaining_count,
  );
  const explicitUsedUses = firstNumber(
    voucher.used_uses,
    voucher.usedUses,
    voucher.usage_count,
    voucher.usageCount,
  );

  if (explicitRemainingUses !== null && explicitUsedUses !== null) {
    return Math.max(0, explicitRemainingUses + explicitUsedUses);
  }

  return explicitUsedUses ?? 0;
};

export const getVoucherRemainingUses = (voucher: VoucherUsageLike): number => {
  return (
    firstNumber(
      voucher.remaining_uses,
      voucher.remainingUses,
      voucher.remaining_use,
      voucher.remain_uses,
      voucher.remaining,
      voucher.remaining_count,
    ) ?? getVoucherInitialUses(voucher)
  );
};

export const getVoucherUsedUses = (voucher: VoucherUsageLike): number => {
  const initialUses = firstNumber(
    voucher.initial_uses,
    voucher.initialUses,
    voucher.number_uses,
    voucher.numberUses,
    voucher.total_uses,
    voucher.totalUses,
  );
  const remainingUses = firstNumber(
    voucher.remaining_uses,
    voucher.remainingUses,
    voucher.remaining_use,
    voucher.remain_uses,
    voucher.remaining,
    voucher.remaining_count,
  );

  if (
    initialUses !== null &&
    remainingUses !== null &&
    remainingUses <= initialUses
  ) {
    return Math.max(0, initialUses - remainingUses);
  }

  const explicitDerivedUsedUses = firstNumber(voucher.used_uses, voucher.usedUses);
  if (explicitDerivedUsedUses !== null) {
    return explicitDerivedUsedUses;
  }

  const explicitUsedUses = firstNumber(voucher.usage_count, voucher.usageCount);
  if (explicitUsedUses !== null) {
    return explicitUsedUses;
  }

  return Math.max(0, getVoucherInitialUses(voucher) - getVoucherRemainingUses(voucher));
};

export const getVoucherInitialBalance = (voucher: VoucherBalanceLike): number => {
  const explicitInitialBalance = firstNumber(voucher.initial_balance);
  if (explicitInitialBalance !== null) {
    return explicitInitialBalance;
  }

  const derivedFromRemainingAndUsed =
    typeof voucher.remaining_balance === "number" &&
    typeof voucher.initial_used_amount === "number"
      ? voucher.remaining_balance + voucher.initial_used_amount
      : null;
  if (derivedFromRemainingAndUsed !== null) {
    return derivedFromRemainingAndUsed;
  }

  return (
    firstNumber(
      voucher.amount,
      voucher.remaining_balance,
      voucher.sale_price,
      voucher.price,
    ) ?? 0
  );
};

export const getVoucherRemainingBalance = (voucher: VoucherBalanceLike): number => {
  return (
    firstNumber(voucher.remaining_balance) ??
    Math.max(0, getVoucherInitialBalance(voucher) - (voucher.initial_used_amount ?? 0))
  );
};

export const getVoucherUsedBalance = (voucher: VoucherBalanceLike): number => {
  const explicitUsedBalance = firstNumber(voucher.initial_used_amount);
  const derivedUsedBalance = Math.max(
    0,
    getVoucherInitialBalance(voucher) - getVoucherRemainingBalance(voucher),
  );

  if (explicitUsedBalance !== null) {
    return Math.max(explicitUsedBalance, derivedUsedBalance);
  }

  return derivedUsedBalance;
};

export const isVoucherExpired = (
  voucher: VoucherAvailabilityLike,
  now: Date = new Date(),
): boolean => {
  const expireAt = firstString(voucher.expire_at, voucher.expireAt);
  if (!expireAt) {
    return false;
  }

  const expireDate = new Date(expireAt);
  if (Number.isNaN(expireDate.getTime())) {
    return false;
  }

  return expireDate.getTime() < now.getTime();
};

export const isVoucherUnavailable = (
  voucher: VoucherAvailabilityLike,
  now: Date = new Date(),
): boolean => {
  const hasInactiveStatus =
    typeof voucher.status === "number" && voucher.status !== VoucherStatus.Active;

  return hasInactiveStatus || isVoucherExpired(voucher, now);
};
