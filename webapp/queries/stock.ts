import {
  getListStockData,
  getStockById,
  createStock,
  getListHistories,
  type IStockGetListParams,
  type IStockGetListResponse,
  type IStockGetList,
  type IStockCreatePayload,
  type IStockHistoryParams,
  type IStockHistoryResponse,
} from "@/lib/api/stock"
import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from "@tanstack/react-query"

export const useGetListStock = (params: IStockGetListParams, options?: any) => {
  return useQuery<IStockGetListResponse>({
    queryKey: ["lists-stock", params],
    queryFn: () => getListStockData(params),
    ...options,
  })
}

export const useGetInfiniteListStock = (params: IStockGetListParams, options?: any) => {
  return useInfiniteQuery<IStockGetListResponse>({
    queryKey: ["lists-stock-infinite", params],
    queryFn: ({ pageParam = 1 }) => getListStockData({ ...params, page_index: pageParam as number }),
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

export const useGetStockById = (id: number) => {
  return useQuery<IStockGetList>({
    queryKey: ["stock", id],
    queryFn: () => getStockById(id),
    enabled: !!id,
  })
}

export const useCreateStock = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: IStockCreatePayload | IStockCreatePayload[]) => createStock(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["lists-stock"] })
      queryClient.invalidateQueries({ queryKey: ["lists-stock-infinite"] })
      queryClient.invalidateQueries({ queryKey: ["stock-histories"] })
    },
  })
}

export const useGetStockHistories = (params: IStockHistoryParams, options?: any) => {
  return useQuery<IStockHistoryResponse>({
    queryKey: ["stock-histories", params],
    queryFn: () => getListHistories(params),
    ...options,
  })
}
