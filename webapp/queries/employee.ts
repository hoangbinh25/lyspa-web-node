import {
  create,
  deleteEmployee,
  getDetail,
  getParticipationDetail,
  getList,
  type IEmployeeSearchParams,
  type IGetEmployeeDetailResponse,
  type IEmployeeParticipationDetailResponse,
  update,
  updateEmployeeRole,
  updateEmployeeAvatar,
  type IUpdateEmployeeRoleResponse,
  type IEmployeeAvatarResponse,
} from "@/lib/api/employee"
import { useInfiniteQuery, useMutation, useQuery } from "@tanstack/react-query"
import { queryClient } from "./"

export const useGetListEmployee = (params: IEmployeeSearchParams, options?: { enabled?: boolean }) => {
  return useInfiniteQuery({
    queryKey: ["employee-list", params],
    queryFn: ({ pageParam = params.page_index ?? 1 }) =>
      getList({ ...params, page_index: pageParam }),
    getNextPageParam: (lastPage) =>
      lastPage.page_index < lastPage.total_pages
        ? lastPage.page_index + 1
        : undefined,
    getPreviousPageParam: (firstPage) =>
      firstPage.page_index > 1 ? firstPage.page_index - 1 : undefined,
    initialPageParam: 1,
    enabled: options?.enabled ?? true,
  })
}

export const useCreateEmployee = () => {
  return useMutation({
    mutationFn: create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-list"] })
    },
  })
}

export const useUpdateEmployee = () => {
  return useMutation({
    mutationFn: update,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-list"] })
      queryClient.invalidateQueries({ queryKey: ["employee-detail"] })
    },
  })
}

export const useDeleteEmployee = () => {
  return useMutation({
    mutationFn: deleteEmployee,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-list"] })
    },
  })
}

export const useUpdateEmployeeRole = () => {
  return useMutation<IUpdateEmployeeRoleResponse, Error, { employeeId: number; role: number }>({
    mutationFn: ({ employeeId, role }) => updateEmployeeRole(employeeId, { role }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-list"] })
      queryClient.invalidateQueries({ queryKey: ["employee-detail"] })
    },
  })
}

export const useGetEmployeeDetail = (id?: number) => {
  return useQuery<IGetEmployeeDetailResponse | null>({
    queryKey: ["employee-detail", id],
    queryFn: () => getDetail(id!),
    enabled: !!id,
  })
}

export const useGetEmployeeParticipationDetail = (id?: number, options?: { enabled?: boolean }) => {
  return useQuery<IEmployeeParticipationDetailResponse | null>({
    queryKey: ["employee-participation-detail", id],
    queryFn: () => getParticipationDetail(id!),
    enabled: Boolean(id) && (options?.enabled ?? true),
    staleTime: 60 * 1000,
  })
}

export const useUploadEmployeeImage = () => {
  return useMutation({
    mutationKey: ["upload-employee-avatar"],
    mutationFn: ({ employeeId, file }: { employeeId: number; file: File }) =>
      updateEmployeeAvatar(employeeId, file),
  })
}
