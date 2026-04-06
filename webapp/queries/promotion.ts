import {
  useMutation,
  useQuery,
  useInfiniteQuery,
  type UseQueryOptions,
} from "@tanstack/react-query"
import * as promotionApi from "@/lib/api/promotion"
import type { Pagination } from "@/lib/api/common"
import { queryClient } from "."

export const useGetPromotionList = (
  params: Partial<promotionApi.IPromotionListQuery>,
  options?: { enabled?: boolean },
) => {
  return useInfiniteQuery({
    queryKey: ["promotion-list", params],
    queryFn: ({ pageParam = 1 }) => promotionApi.getList({ ...params, page_index: pageParam }),
    getNextPageParam: (lastPage) => {
      if (lastPage.page_index < lastPage.total_pages) {
        return lastPage.page_index + 1
      }
      return undefined
    },
    initialPageParam: 1,
    ...options,
  })
}

export const useGetPromotionDetail = (
  id: number,
  options?: Omit<UseQueryOptions<promotionApi.IPromotionListItem>, "queryKey" | "queryFn">,
) => {
  return useQuery({
    queryKey: ["promotion-detail", id],
    queryFn: () => promotionApi.getDetail(id),
    enabled: !!id,
    ...options,
  })
}

export const useCreatePromotion = () => {
  return useMutation({
    mutationFn: promotionApi.createPromotion,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["promotion-list"] })
    },
  })
}

export const useUpdatePromotion = () => {
  return useMutation({
    mutationFn: promotionApi.updatePromotion,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["promotion-list"] })
      queryClient.invalidateQueries({ queryKey: ["promotion-detail"] })
    },
  })
}

export const useDeletePromotion = () => {
  return useMutation({
    mutationFn: promotionApi.deletePromotion,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["promotion-list"] })
    },
  })
}

// Voucher Batch Queries
export const useGetVoucherBatchList = (promotionId: number) => {
  return useQuery({
    queryKey: ["voucher-batch-list", promotionId],
    queryFn: () => promotionApi.getVoucherBatchList(promotionId),
    enabled: !!promotionId,
  })
}

export const useCreateVoucherBatch = () => {
  return useMutation({
    mutationFn: promotionApi.createVoucherBatch,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["voucher-batch-list"] })
    },
  })
}

export const useUpdateVoucherBatch = () => {
  return useMutation({
    mutationFn: promotionApi.updateVoucherBatch,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["voucher-batch-list"] })
    },
  })
}

// Voucher Queries
export const useGetVoucherList = (batchId: number) => {
  return useQuery({
    queryKey: ["voucher-list", batchId],
    queryFn: () => promotionApi.getVoucherList(batchId),
    enabled: !!batchId,
  })
}

export const useGenerateVouchers = () => {
  return useMutation({
    mutationFn: promotionApi.generateVouchers,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["voucher-list"] })
    },
  })
}

// Coupon Queries
export const useGetAllCoupons = () => {
  return useQuery({
    queryKey: ["coupon-list-all"],
    queryFn: () => promotionApi.getAllCoupons(),
  })
}

export const useGetUsableCoupons = (
  params: Partial<promotionApi.IUsableCouponQuery>,
  options?: Omit<
    UseQueryOptions<Pagination<promotionApi.IUsableCoupon>>,
    "queryKey" | "queryFn"
  >,
) => {
  return useQuery({
    queryKey: ["coupon-usable", params],
    queryFn: () => promotionApi.getUsableCoupons(params),
    ...options,
  })
}

export const useCreateCoupon = () => {
  return useMutation({
    mutationFn: promotionApi.createCoupon,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["voucher-list"] })
      queryClient.invalidateQueries({ queryKey: ["coupon-list-all"] })
    },
  })
}
