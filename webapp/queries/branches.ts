import {
  createBranchBankAccount,
  createBranch,
  deleteBranchBankAccount,
  deleteBranch,
  getBranchDetail,
  getList,
  getMyBranches,
  type IBranchBankAccountPayload,
  type IBranchListParams,
  toggleBranchStatus,
  updateBranchBankAccount,
  updateBranch,
  type IBranchCreateUpdate,
} from "@/lib/api/branch"
import { useAuth } from "@/contexts/auth-context"
import { Permission } from "@/lib/auth/types"
import { useInfiniteQuery, useMutation, useQuery } from "@tanstack/react-query"

export const useGetBranchList = (params: Partial<IBranchListParams> = {}, options?: { enabled?: boolean }) => {
  const { isAuthenticated, isLoading, hasPermission } = useAuth()
  const canViewBranches = hasPermission(Permission.VIEW_BRANCHES)

  return useInfiniteQuery({
    queryKey: ["branch-list", params],
    queryFn: async ({ pageParam = 1 }) => {
      if (!canViewBranches) {
        const items = await getMyBranches()
        return {
          items,
          page_index: 1,
          page_size: items.length,
          total_count: items.length,
          total_pages: 1,
          is_success: true,
          status_code: 200,
        }
      }
      return getList({ ...(params as IBranchListParams), page_index: pageParam })
    },
    getNextPageParam: (lastPage) => {
      if (lastPage.page_index >= lastPage.total_pages) {
        return undefined
      }
      return lastPage.page_index + 1
    },
    initialPageParam: 1,
    enabled: (options?.enabled ?? true) && isAuthenticated && !isLoading,
  })
}

export const useCreateBranch = () => {
  return useMutation({
    mutationFn: (data: IBranchCreateUpdate) => createBranch(data),
  })
}

export const useUpdateBranch = () => {
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: IBranchCreateUpdate }) => updateBranch(id, data),
  })
}

export const useDeleteBranch = () => {
  return useMutation({
    mutationFn: (id: number) => deleteBranch(id),
  })
}

export const useToggleBranchStatus = () => {
  return useMutation({
    mutationFn: ({ id, is_active }: { id: number; is_active: boolean }) => toggleBranchStatus(id, is_active),
  })
}

export const useGetBranchDetail = (id: number, options?: { enabled?: boolean }) => {
  const { isAuthenticated, isLoading } = useAuth()

  return useQuery({
    queryKey: ["branch-detail", id],
    queryFn: () => getBranchDetail(id),
    enabled: (options?.enabled ?? true) && Boolean(id) && isAuthenticated && !isLoading,
  })
}

export const useGetListBranch = useGetBranchList

export const useCreateBranchBankAccount = () => {
  return useMutation({
    mutationFn: ({
      branchId,
      data,
    }: {
      branchId: number
      data: IBranchBankAccountPayload
    }) => createBranchBankAccount(branchId, data),
  })
}

export const useUpdateBranchBankAccount = () => {
  return useMutation({
    mutationFn: ({
      branchId,
      bankAccountId,
      data,
    }: {
      branchId: number
      bankAccountId: number
      data: IBranchBankAccountPayload
    }) => updateBranchBankAccount(branchId, bankAccountId, data),
  })
}

export const useDeleteBranchBankAccount = () => {
  return useMutation({
    mutationFn: ({
      branchId,
      bankAccountId,
    }: {
      branchId: number
      bankAccountId: number
    }) => deleteBranchBankAccount(branchId, bankAccountId),
  })
}
