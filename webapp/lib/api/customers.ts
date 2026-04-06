import { api } from "."
import type { BirthdayFilter, Gender, Rank } from "../types/customer"

export interface IAdvancedSearchParams {
  branch_ids?: number[]
  group_ids?: number[]
  used_voucher_ids?: number[]
  service_ids?: number[]
  product_ids?: number[]
  birthday_filter?: BirthdayFilter
  gender?: Gender
  rank?: Rank
  min_debt?: number
  max_debt?: number
  debt_from_date?: string // ISO 8601 format
  debt_to_date?: string // ISO 8601 format
  min_sales?: number
  max_sales?: number
}

export interface CustomerSearchParams extends IAdvancedSearchParams {
  code?: string
  name?: string
  phone_number?: string
  page_index?: number
  page_size?: number
  text_search?: string
}

export interface ApiBranch {
  id: number
  created_by: string
  created_date: string
  updated_by: string
  updated_date: string
  branch_name: string
  address: string
  city: string
  is_active: boolean
}

// Aliases tiện dụng
export type ISODateString = string // e.g. "2025-08-18T17:08:53.8556319"
export type Nullable<T> = T | null

// Nếu backend đã thống nhất mã số → có thể thay number bằng enum/union:
// export enum Gender { Unknown = 0, Male = 1, Female = 2 }
// export type RankCode = 0 | 1 | 2 | 3 | 4 | 5
// export type ClientSourceCode = 0 | 1 | 2 | 3

// Khối audit chung
export interface Auditable {
  created_by: string
  created_date: ISODateString
  updated_by: string
  updated_date: ISODateString
}

export interface Branch extends Auditable {
  id: number
  branch_name: string
  address: string
  city: string
  is_active: boolean
}

export interface Group extends Auditable {
  id: number
  name: string
  description: string
  customer_ids: number[] | null
}

export interface ApiCustomer extends Auditable {
  id: number

  code: string
  avatar: string
  full_name: string
  phone_number: string
  facebook: string
  email: string

  // Có thể thay number bằng enum/union code nếu bạn đã có mapping
  gender: number // ví dụ: 0|1|2
  rank: number // ví dụ: 0..n (RankCode)
  client_source: number // ví dụ: 0..n (ClientSourceCode)

  zalo_number: Nullable<string>
  web_site: Nullable<string>
  height: Nullable<number>
  weight: Nullable<number>
  card_code: Nullable<string>
  job_title: Nullable<string>
  company_name: Nullable<string>
  tax_number: Nullable<string>
  nation: Nullable<string>
  birth_date: Nullable<ISODateString>

  address_line: string
  ward: string
  district: string
  city: string

  referral_name: Nullable<string>
  is_active: boolean
  description: Nullable<string>

  branch_ids: number[]
  branches: Branch[]

  group_ids: number[]
  groups: Group[]
}

export interface Customer {
  id: string
  code: string
  name: string
  initials: string
  bgColor: string
  phone: string
  email?: string
  gender: string
  source: string
  referrer: string
  branches: string
  branchNames?: string[]
  address?: string
  birthday?: string
  groups?: string[]
  company?: string
  occupation?: string
  points?: number
  tier?: string
  note?: string
  zalo_number?: string
  web_site?: string
  facebook?: string
  height?: number
  weight?: number
  card_code?: string
  job_title?: string
  company_name?: string
  tax_number?: string
  nation?: string
  birth_date?: string
}

export const transformApiCustomer = (apiCustomer: ApiCustomer): Customer => {
  const colors = ["#4a90e2", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#c53030", "#059669"]
  const genderMap = { 0: "Nam", 1: "Nữ", 2: "Khác" }
  const tierMap = {
    0: "Thường",
    1: "Bạc",
    2: "Vàng",
    3: "Bạch kim",
    4: "Kim cương",
  }

  const branchNames = (apiCustomer?.branches || []).map((b) => b.branch_name).filter(Boolean)

  return {
    id: apiCustomer.id.toString(),
    name: apiCustomer.full_name,
    code: apiCustomer.code,
    initials: apiCustomer.full_name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .substring(0, 2),
    bgColor: colors[Math.abs(apiCustomer.id) % colors.length],
    phone: apiCustomer.phone_number,
    email: apiCustomer.email,
    gender: genderMap[apiCustomer.gender as keyof typeof genderMap] || "Khác",
    source: apiCustomer.client_source === 0 ? "Website" : "Khác",
    referrer: apiCustomer.referral_name !== null ? `Ref: ${apiCustomer.referral_name}` : "Trực tiếp",
    branchNames,
    branches: branchNames.join(", ") || "Chưa xác định",
    address: `${apiCustomer.address_line}, ${apiCustomer.ward}, ${apiCustomer.district}, ${apiCustomer.city}`.replace(
      /^, |, $|, , /g,
      "",
    ),
    birthday: apiCustomer.birth_date || "",
    groups: [],
    note: apiCustomer.description || "",
    zalo_number: apiCustomer.zalo_number || "",
    web_site: apiCustomer.web_site || "",
    facebook: apiCustomer.facebook || "",
    height: apiCustomer.height || 0,
    weight: apiCustomer.weight || 0,
    card_code: apiCustomer.card_code || "",
    company: apiCustomer.company_name || "",
    occupation: apiCustomer.job_title || "",
    points: 0,
    tier: tierMap[apiCustomer.rank as keyof typeof tierMap] || "Thường",
  }
}

export const getCustomerBranchLabel = (customer: Pick<Customer, "branchNames" | "branches">) => {
  const names =
    (Array.isArray(customer.branchNames) && customer.branchNames.length
      ? customer.branchNames
      : customer.branches
          ?.split(",")
          .map((name) => name.trim())
          .filter(Boolean)) || []

  if (!names.length) return "Chưa xác định"
  if (names.length === 1) return names[0]
  return `${names[0]} +${names.length - 1}`
}

export const customerApi = {
  searchCustomers: async (
    params: CustomerSearchParams = {},
  ): Promise<{
    data: ApiCustomer[]
    pageIndex: number
    pageSize: number
    totalCount: number
  }> => {
    try {
      const response = await api.get("/customers/search", {
        params,
      })

      return {
        data: response.data.items || [],
        pageIndex: params.page_index || 1,
        pageSize: params.page_size || 20,
        totalCount: response.data.total_count || 0,
      }
    } catch (error) {
      console.warn("API not accessible, using mock data:", error, api)

      // Filter mock data based on search params
      let filteredData: ApiCustomer[] = []

      if (params.name) {
        filteredData = filteredData.filter((customer) =>
          customer.full_name.toLowerCase().includes(params.name!.toLowerCase()),
        )
      }

      if (params.phone_number) {
        filteredData = filteredData.filter((customer) => customer.phone_number.includes(params.phone_number!))
      }

      if (params.gender !== undefined) {
        filteredData = filteredData.filter((customer) => customer.gender === params.gender)
      }

      if (params.rank !== undefined) {
        filteredData = filteredData.filter((customer) => customer.rank === params.rank)
      }

      const pageSize = params.page_size || 20
      const pageIndex = params.page_index || 1
      const startIndex = pageIndex * pageSize
      const endIndex = startIndex + pageSize

      return {
        data: filteredData.slice(startIndex, endIndex),
        pageIndex,
        pageSize,
        totalCount: filteredData.length,
      }
    }
  },

  getCustomerById: async (id?: number): Promise<ApiCustomer> => {
    if (!id) {
      throw new Error("Customer id is required")
    }
    try {
      const response = await api.get(`/customers/${id}`)
      return response.data
    } catch (error) {
      console.warn("API not accessible, using mock data for customer:", id, error)
      const customer: ApiCustomer | null = null
      if (!customer) {
        throw new Error(`Customer with id ${id} not found`)
      }
      return customer
    }
  },

  getSpendingStatistics: async (params: CustomerStatisticsParams = {}): Promise<CustomerStatisticsResponse> => {
    try {
      const response = await api.get("/customers/statistics/spending", {
        params,
      })
      return response.data
    } catch (error) {
      console.error("Error fetching spending statistics:", error)
      throw error
    }
  },

  getDebtStatistics: async (
    params: Omit<CustomerStatisticsParams, "amount_mode"> = {},
  ): Promise<CustomerStatisticsResponse> => {
    try {
      const response = await api.get("/customers/statistics/debt", {
        params,
      })
      return response.data
    } catch (error) {
      console.error("Error fetching debt statistics:", error)
      throw error
    }
  },
}

export const deleteCustomer = async (id: string) => {
  try {
    await api.delete(`/customers/${id}`)
    return true
  } catch (error) {
    console.error("Error deleting customer:", error)
    return false
  }
}

export interface CustomerDashboard {
  total_customers: number
  new_customers: number
  daily_birth_customers: number
  monthly_birth_customers: number
}

export const customerDashboard = async () => {
  try {
    const response = await api.get("/customers/dashboard")
    return response.data as CustomerDashboard
  } catch (error) {
    console.error("Error fetching customer dashboard:", error)
    return null
  }
}

export interface CustomerUpdateBody {
  avatar?: string
  full_name?: string
  phone_number: string
  facebook?: string
  email?: string
  gender?: number
  rank?: number
  zalo_number?: string
  web_site?: string
  height?: number
  weight?: number
  card_code?: string
  job_title?: string
  company_name?: string
  tax_number?: string
  nation?: string
  birth_date?: ISODateString
  address_line?: string
  ward?: string
  district?: string
  city?: string
  client_source?: number
  referral_name?: string
  description?: string
  branch_ids?: number[]
  group_ids?: number[]
}

export const updateCustomer = async (id: number, body: Partial<CustomerUpdateBody>) => {
  try {
    await api.put(`/customers/${id}`, body)
    return true
  } catch (error) {
    console.error("Error updating customer:", error)
    return false
  }
}

export const createCustomer = async (body: Partial<CustomerUpdateBody>) => {
  try {
    const response = await api.post("/customers", JSON.stringify(body), {
      headers: {
        "Content-Type": "application/json",
      },
    })
    return response.data
  } catch (error) {
    console.error("Error creating customer:", error)
    throw error
  }
}

export const uploadCustomerImages = async ({
  customerId,
  files,
}: {
  customerId: number
  files: File[]
}) => {
  console.log(" uploadCustomerImages called with:", {
    customerId,
    filesCount: files?.length,
    files: files?.map((f) => ({ name: f.name, size: f.size, type: f.type })),
  })

  const formData = new FormData()

  if (!files || !Array.isArray(files) || files.length === 0) {
    throw new Error("No files provided for upload")
  }

  files.forEach((file, index) => {
    console.log(` Appending file ${index}:`, file.name, file.size, file.type)
    formData.append(`files`, file)
  })

  console.log(" FormData entries:")
  for (const pair of formData.entries()) {
    console.log("", pair[0], pair[1])
  }

  const response = await api.post(`/customers/${customerId}/upload-images`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  })

  console.log(" Upload response:", response.data)

  return response.data
}

export const deleteCustomerImages = async (customerId: number, imageIds: number[]) => {
  try {
    await api.delete(`/customers/${customerId}/delete-images`, {
      data: imageIds,
    })
    return true
  } catch (error) {
    console.error("Error deleting images:", error)
    return false
  }
}

export const getCustomerImages = async (customerId: number) => {
  try {
    const response = await api.get(`/customers/${customerId}/images`)
    return response.data
  } catch (error) {
    console.error("Error fetching images:", error)
    throw error
  }
}

export const updateCustomerImageNotes = async ({
  customerId,
  updates,
}: {
  customerId: number
  updates: Array<{ image_id: number; notes: string }>
}) => {
  try {
    const response = await api.put(`/customers/${customerId}/update-image-notes`, updates)
    return response.data
  } catch (error) {
    console.error("Error updating image notes:", error)
    throw error
  }
}

// Purchased Services/Products Types
export interface PurchasedItem {
  orderDetailId: number
  orderId: number
  orderCode: string
  branchId: number
  status: number
  purchasedAt: string
  refId: number | null
  code: string
  nameSnapshot: string
  unitPrice: number
  qty: number
  total: number
}

export interface PurchasedItemsResponse {
  items: PurchasedItem[]
  pageIndex: number
  totalPages: number
  totalCount: number
}

export interface PurchasedItemsParams {
  page_index?: number
  page_size?: number
  text_search?: string
}

export interface CustomerNoteItem {
  id: number
  customer_id: number
  note: string
  created_by: string
  created_date: string
}

export interface CustomerNotesParams {
  page_index?: number
  page_size?: number
  text_search?: string
}

export interface CustomerNotesResponse {
  status_code: number
  items: CustomerNoteItem[]
  total_count: number
  page_index: number
  total_pages: number
}

export interface CreateCustomerNoteBody {
  note: string
}

export interface CreateCustomerNoteResponse {
  is_success: boolean
  items: CustomerNoteItem
  error_message?: string | null
}

export interface GroupedPurchasedItem {
  refId: number | null
  nameSnapshot: string
  code: string
  totalQty: number
  totalAmount: number
  firstPurchasedAt: string
  lastPurchasedAt: string
  orderCount: number
  latestOrderId: number | null
  latestOrderCode: string
}

const normalizePurchasedItem = (item: PurchasedItem | any): PurchasedItem => ({
  orderDetailId: item.orderDetailId ?? item.order_detail_id ?? 0,
  orderId: item.orderId ?? item.order_id ?? 0,
  orderCode: item.orderCode ?? item.order_code ?? "",
  branchId: item.branchId ?? item.branch_id ?? 0,
  status: item.status ?? 0,
  purchasedAt: item.purchasedAt ?? item.purchased_at ?? "",
  refId: item.refId ?? item.ref_id ?? null,
  code: item.code ?? "",
  nameSnapshot: item.nameSnapshot ?? item.name_snapshot ?? "",
  unitPrice: item.unitPrice ?? item.unit_price ?? 0,
  qty: item.qty ?? 0,
  total: item.total ?? 0,
})

// Get purchased services for a customer
export const getPurchasedServices = async (
  customerId: number,
  params: PurchasedItemsParams = {},
): Promise<PurchasedItemsResponse> => {
  try {
    const response = await api.get(`/customers/${customerId}/purchased-services`, {
      params,
    })
    return response.data
  } catch (error) {
    console.error("Error fetching purchased services:", error)
    throw error
  }
}

// Get purchased products for a customer
export const getPurchasedProducts = async (
  customerId: number,
  params: PurchasedItemsParams = {},
): Promise<PurchasedItemsResponse> => {
  try {
    const response = await api.get(`/customers/${customerId}/purchased-products`, {
      params,
    })
    return response.data
  } catch (error) {
    console.error("Error fetching purchased products:", error)
    throw error
  }
}

// Helper function to group purchased items by service/product
export const groupPurchasedItems = (items: PurchasedItem[]): GroupedPurchasedItem[] => {
  const normalizedItems = items.map(normalizePurchasedItem)
  const grouped = Object.values(
    normalizedItems.reduce(
      (acc, item) => {
        const key = item.refId ?? (item.nameSnapshot ? `name:${item.nameSnapshot}` : `detail:${item.orderDetailId}`)
        if (!acc[key]) {
          acc[key] = {
            refId: item.refId,
            nameSnapshot: item.nameSnapshot,
            code: item.code,
            totalQty: 0,
            totalAmount: 0,
            firstPurchasedAt: item.purchasedAt,
            lastPurchasedAt: item.purchasedAt,
            latestOrderId: item.orderId || null,
            latestOrderCode: item.orderCode,
            orderIds: new Set<number>(),
          }
        }
        acc[key].totalQty += item.qty
        acc[key].totalAmount += item.total
        acc[key].firstPurchasedAt =
          acc[key].firstPurchasedAt < item.purchasedAt ? acc[key].firstPurchasedAt : item.purchasedAt
        acc[key].lastPurchasedAt =
          acc[key].lastPurchasedAt > item.purchasedAt ? acc[key].lastPurchasedAt : item.purchasedAt
        const currentLastPurchasedAt = Date.parse(acc[key].lastPurchasedAt || "")
        const nextPurchasedAt = Date.parse(item.purchasedAt || "")
        if (
          Number.isFinite(nextPurchasedAt)
          && (!Number.isFinite(currentLastPurchasedAt) || nextPurchasedAt >= currentLastPurchasedAt)
        ) {
          acc[key].latestOrderId = item.orderId || null
          acc[key].latestOrderCode = item.orderCode
        }
        acc[key].orderIds.add(item.orderId)
        return acc
      },
      {} as Record<string, any>,
    ),
  ).map((entry) => ({
    ...entry,
    orderCount: entry.orderIds.size,
    orderIds: undefined,
  }))

  return grouped as GroupedPurchasedItem[]
}

export const getCustomerNotes = async (
  customerId: number,
  params: CustomerNotesParams = {},
): Promise<CustomerNotesResponse> => {
  const res = await api.get(`/Customers/${customerId}/notes`, { params })
  return res.data
}

export const createCustomerNote = async (
  customerId: number,
  body: CreateCustomerNoteBody,
): Promise<CreateCustomerNoteResponse> => {
  const res = await api.post(`/Customers/${customerId}/notes`, body)
  return res.data
}

// Statistics Types
export interface CustomerAmountStatisticDto {
  customer_id: number
  customer_code: string
  full_name: string
  phone_number: string
  amount: number
  last_date: string
  order_count: number
  debt_order_count: number
  payment_count: number
}

export interface CustomerStatisticsParams {
  page_index?: number
  page_size?: number
  text_search?: string
  branch_id?: number
  from_date?: string // ISO 8601 format
  to_date?: string // ISO 8601 format
  amount_mode?: "grand_total" | "paid_total"
  date_mode?: "order_date" | "payment_date"
  sort_by?: "amount" | "date"
  is_descending?: boolean
}

export interface CustomerStatisticsResponse {
  items: CustomerAmountStatisticDto[]
  total_count: number
  page_index: number
  page_size: number
  total_pages: number
  total_amount: number | null
  total_paid: number | null
  total_debt: number | null
}

// Get spending statistics
export const getSpendingStatistics = async (
  params: CustomerStatisticsParams = {},
): Promise<CustomerStatisticsResponse> => {
  try {
    const response = await api.get("/customers/statistics/spending", {
      params,
    })
    return response.data
  } catch (error) {
    console.error("Error fetching spending statistics:", error)
    throw error
  }
}

// Get debt statistics
export const getDebtStatistics = async (
  params: Omit<CustomerStatisticsParams, "amount_mode"> = {},
): Promise<CustomerStatisticsResponse> => {
  try {
    const response = await api.get("/customers/statistics/debt", {
      params,
    })
    return response.data
  } catch (error) {
    console.error("Error fetching debt statistics:", error)
    throw error
  }
}
