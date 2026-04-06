import {
  createCustomer,
  createCustomerNote,
  customerApi,
  customerDashboard,
  type CustomerSearchParams,
  type CustomerUpdateBody,
  deleteCustomer,
  deleteCustomerImages,
  getCustomerNotes,
  getCustomerImages,
  transformApiCustomer,
  updateCustomer,
  uploadCustomerImages,
  updateCustomerImageNotes,
  getPurchasedServices,
  getPurchasedProducts,
  type PurchasedItemsParams,
  type CustomerNotesParams,
} from "@/lib/api/customers"
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
} from "@tanstack/react-query"
import { queryClient } from "."

export const useCustomers = (
  params: CustomerSearchParams = {},
  options?: { enabled?: boolean },
) => {
  return useInfiniteQuery({
    queryKey: ["customers", params],
    queryFn: ({ pageParam }) =>
      customerApi.searchCustomers({
        ...params,
        page_index: pageParam,
        page_size: params.page_size || 20,
      }),
    getNextPageParam: (lastPage) => {
      const nextPage = lastPage.pageIndex + 1
      const totalPages = Math.ceil(lastPage.totalCount / lastPage.pageSize)
      return nextPage < totalPages ? nextPage : undefined
    },
    initialPageParam: 1,
    ...options,
  })
}

export const useCustomer = (
  id?: number,
  options?: { enabled?: boolean },
) => {
  return useQuery({
    queryKey: ["customer", id],
    queryFn: () => customerApi.getCustomerById(id),
    enabled: !!id,
    ...options,
  })
}

export const useDeleteCustomer = () => {
  return useMutation({
    mutationKey: ["delete-customer"],
    mutationFn: deleteCustomer,
  })
}

export const useCustomerDashboard = () => {
  return useQuery({
    queryKey: ["customer-dashboard"],
    queryFn: customerDashboard,
  })
}

export const useCustomerUpdate = (id: number) => {
  return useMutation({
    mutationKey: ["update-customer", id],
    mutationFn: (body: Partial<CustomerUpdateBody>) => updateCustomer(id, body),
  })
}

export const useCustomerCreate = () => {
  return useMutation({
    mutationKey: ["create-customer"],
    mutationFn: createCustomer,
  })
}

export const useUploadCustomerImages = () => {
  return useMutation({
    mutationKey: ["upload-customer-images"],
    mutationFn: uploadCustomerImages,
  })
}

export const useDeleteCustomerImages = () => {
  return useMutation({
    mutationKey: ["delete-customer-images"],
    mutationFn: ({ customerId, imageIds }: { customerId: number; imageIds: number[] }) =>
      deleteCustomerImages(customerId, imageIds),
  })
}

export const useGetCustomerImages = (customerId: number) => {
  return useQuery({
    queryKey: ["customer-images", customerId],
    queryFn: () => getCustomerImages(customerId),
    enabled: !!customerId,
  })
}

export const useUpdateCustomerImageNotes = () => {
  return useMutation({
    mutationKey: ["update-customer-image-notes"],
    mutationFn: updateCustomerImageNotes,
  })
}

export const usePurchasedServices = (
  customerId: number,
  params: PurchasedItemsParams = {},
  options?: { enabled?: boolean },
) => {
  return useQuery({
    queryKey: ["purchased-services", customerId, params],
    queryFn: () => getPurchasedServices(customerId, params),
    enabled: !!customerId,
    ...options,
  })
}

export const usePurchasedProducts = (
  customerId: number,
  params: PurchasedItemsParams = {},
  options?: { enabled?: boolean },
) => {
  return useQuery({
    queryKey: ["purchased-products", customerId, params],
    queryFn: () => getPurchasedProducts(customerId, params),
    enabled: !!customerId,
    ...options,
  })
}

export { transformApiCustomer }

export const useCustomerNotes = (customerId?: number, params: CustomerNotesParams = {}) => {
  return useQuery({
    queryKey: ["customer-notes", customerId, params],
    queryFn: () => getCustomerNotes(customerId as number, params),
    enabled: !!customerId,
  })
}

export const useCreateCustomerNote = (customerId?: number) => {
  return useMutation({
    mutationKey: ["create-customer-note", customerId],
    mutationFn: (body: { note: string }) => createCustomerNote(customerId as number, body),
    onSuccess: () => {
      if (customerId) {
        queryClient.invalidateQueries({
          queryKey: ["customer-notes", customerId],
        })
      }
    },
  })
}

export const useSpendingStatistics = (params: {
  page_index?: number
  page_size?: number
  text_search?: string
  branch_id?: number
  from_date?: string
  to_date?: string
  amount_mode?: "grand_total" | "paid_total"
  date_mode?: "order_date" | "payment_date"
  sort_by?: "amount" | "date" | "name"
  is_descending?: boolean
}) => {
  return useQuery({
    queryKey: ["spending-statistics", params],
    queryFn: () => {
      const apiParams: any = {
        page_index: params.page_index || 1,
        page_size: params.page_size || 20,
        amount_mode: params.amount_mode || "grand_total",
        date_mode: params.date_mode || "order_date",
        sort_by: params.sort_by || "amount",
        is_descending: params.is_descending ?? true,
      }

      if (params.text_search) apiParams.text_search = params.text_search
      if (params.branch_id) apiParams.branch_id = params.branch_id
      if (params.from_date) apiParams.from_date = params.from_date
      if (params.to_date) apiParams.to_date = params.to_date

      return customerApi.getSpendingStatistics(apiParams)
    },
    staleTime: 30_000, // 30 seconds
  })
}

export const useDebtStatistics = (params: {
  page_index?: number
  page_size?: number
  text_search?: string
  branch_id?: number
  from_date?: string
  to_date?: string
  date_mode?: "order_date" | "payment_date"
  sort_by?: "amount" | "date" | "name"
  is_descending?: boolean
}) => {
  return useQuery({
    queryKey: ["debt-statistics", params],
    queryFn: () => {
      const apiParams: any = {
        page_index: params.page_index || 1,
        page_size: params.page_size || 20,
        date_mode: params.date_mode || "order_date",
        sort_by: params.sort_by || "amount",
        is_descending: params.is_descending ?? true,
      }

      if (params.text_search) apiParams.text_search = params.text_search
      if (params.branch_id) apiParams.branch_id = params.branch_id
      if (params.from_date) apiParams.from_date = params.from_date
      if (params.to_date) apiParams.to_date = params.to_date

      return customerApi.getDebtStatistics(apiParams)
    },
    staleTime: 30_000, // 30 seconds
  })
}
