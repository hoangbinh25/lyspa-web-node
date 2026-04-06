import type { IPromotionListItem, IVoucherBatch, IVoucher } from "@/lib/api/promotion"
import type { Pagination } from "@/lib/api/common"

export const mockPromotions: IPromotionListItem[] = [
  {
    id: 1,
    code: "KM000002",
    name: "Flashsale",
    customer_group: "Tất cả",
    from_date: "2025-10-29T14:01:00",
    to_date: "2025-12-29T14:01:00",
    branch: "Tất cả",
    note: "",
    status: "active",
    created_by: "Admin",
    created_date: "2025-10-29T14:01:00",
    updated_by: "Admin",
    updated_date: "2025-10-29T14:01:00",
  },
  {
    id: 2,
    code: "KM000001",
    name: "Voucher10%",
    customer_group: "VIP",
    from_date: "2025-10-27T00:47:00",
    to_date: "2025-12-27T00:47:00",
    branch: "Geen",
    note: "Khuyến mãi cho khách hàng VIP",
    status: "active",
    created_by: "Admin",
    created_date: "2025-10-27T00:47:00",
    updated_by: "Admin",
    updated_date: "2025-10-27T00:47:00",
  },
  {
    id: 3,
    code: "KM000003",
    name: "Giảm giá mùa hè",
    customer_group: "Tất cả",
    from_date: "2025-06-01T00:00:00",
    to_date: "2025-08-31T23:59:00",
    branch: "Tất cả",
    note: "Chương trình Khuyến mãi mùa hè",
    status: "inactive",
    created_by: "Admin",
    created_date: "2025-05-15T10:00:00",
    updated_by: "Admin",
    updated_date: "2025-05-15T10:00:00",
  },
]

export const mockVoucherBatches: Record<number, IVoucherBatch[]> = {
  1: [
    {
      id: 1,
      code: "BATCH001",
      name: "Chương trình Flash Sale 1",
      discount_value: 50000,
      discount_type: "VND",
      status: "active",
      min_order_value: 200000,
      from_date: "2025-10-30T00:00:00",
      to_date: "2026-04-30T23:59:00",
      apply_by_month: false,
      apply_by_day: false,
      apply_by_weekday: false,
      apply_by_hour: false,
      apply_all_branches: true,
      apply_specific_branch: false,
      apply_all_customers: true,
      apply_customer_group: false,
      apply_all_accounts: true,
      apply_specific_account: false,
      allow_multiple_vouchers: false,
      promotion_id: 1,
    },
  ],
  2: [
    {
      id: 2,
      code: "BATCH002",
      name: "Chương trình VIP 10%",
      discount_value: 10,
      discount_type: "%",
      status: "active",
      min_order_value: 500000,
      from_date: "2025-10-27T00:00:00",
      to_date: "2025-12-27T23:59:00",
      apply_by_month: false,
      apply_by_day: false,
      apply_by_weekday: false,
      apply_by_hour: false,
      apply_all_branches: false,
      apply_specific_branch: true,
      apply_all_customers: false,
      apply_customer_group: true,
      apply_all_accounts: false,
      apply_specific_account: false,
      allow_multiple_vouchers: true,
      promotion_id: 2,
    },
  ],
}

export const mockVouchers: Record<number, IVoucher[]> = {
  1: [
    {
      id: 1,
      code: "FS2025001",
      buyer: "Nguyễn Văn A",
      issue_date: "2025-10-30T10:00:00",
      expiry_date: "2026-04-30T23:59:00",
      use_date: "2025-11-05T14:30:00",
      price: 50000,
      status: "used",
      batch_id: 1,
    },
    {
      id: 2,
      code: "FS2025002",
      buyer: "Trần Thị B",
      issue_date: "2025-10-30T10:00:00",
      expiry_date: "2026-04-30T23:59:00",
      price: 50000,
      status: "active",
      batch_id: 1,
    },
    {
      id: 3,
      code: "FS2025003",
      buyer: "Nguyễn Văn C",
      issue_date: "2025-10-30T10:00:00",
      expiry_date: "2026-04-30T23:59:00",
      price: 50000,
      status: "active",
      batch_id: 1,
    },
  ],
  2: [
    {
      id: 4,
      code: "VIP2025001",
      buyer: "Lê Văn C",
      issue_date: "2025-10-27T09:00:00",
      expiry_date: "2025-12-27T23:59:00",
      price: 100000,
      status: "active",
      batch_id: 2,
    },
  ],
}

export const filterPromotions = (
  promotions: IPromotionListItem[],
  filters: {
    text_search?: string
    status?: string
    branch?: string
    customer_group?: string
  },
): IPromotionListItem[] => {
  let filtered = [...promotions]

  if (filters.text_search) {
    const search = filters.text_search.toLowerCase()
    filtered = filtered.filter((p) => p.code.toLowerCase().includes(search) || p.name.toLowerCase().includes(search))
  }

  if (filters.status && filters.status !== "all") {
    filtered = filtered.filter((p) => p.status === filters.status)
  }

  if (filters.branch && filters.branch !== "all") {
    filtered = filtered.filter((p) => p.branch === filters.branch || p.branch === "Tất cả")
  }

  if (filters.customer_group && filters.customer_group !== "all") {
    filtered = filtered.filter((p) => p.customer_group === filters.customer_group || p.customer_group === "Tất cả")
  }

  return filtered
}

export const paginateResults = <T,>(items: T[], pageIndex: number, pageSize: number): Pagination<T> => {
  const startIndex = (pageIndex - 1) * pageSize
  const endIndex = startIndex + pageSize
  const paginatedItems = items.slice(startIndex, endIndex)

  return {
    items: paginatedItems,
    page_index: pageIndex,
    page_size: pageSize,
    total_pages: Math.ceil(items.length / pageSize),
    total_count: items.length,
    is_success: true,
    status_code: 200,
  }
}
