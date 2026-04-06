import {
  createCommissionGroup,
  deleteCommissionGroup,
  getById,
  getByTargetType,
  getByEmployee,
  getEmployeeCommissionSettings,
  ITargetTypeParams,
  quickUpdateCommission,
  updateEmployeeCommission,
  updateGroupCommission,
  updateGroupInfo,
} from "@/lib/api/employee-commission";
import { useMutation, useQuery } from "@tanstack/react-query";
import { queryClient } from ".";

export const useCreateCommissionGroup = () => {
  return useMutation({
    mutationFn: createCommissionGroup,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["commission-group-list"] });
      queryClient.invalidateQueries({ queryKey: ["employee-commission-settings"] });
    },
  });
};

export const useUpdateGroupInfo = () => {
  return useMutation({
    mutationFn: updateGroupInfo,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["commission-group-list"] });
      queryClient.invalidateQueries({ queryKey: ["employee-commission-settings"] });
    },
  });
};

export const useGetCommissionGroupById = (id: number) => {
  return useQuery({
    queryKey: ["commission-group", id],
    queryFn: () => getById(id),
    enabled: !!id,
  });
};

export const useGetCommissionGroupByTargetType = (
  params: ITargetTypeParams
) => {
  return useQuery({
    queryKey: ["commission-group-list", params],
    queryFn: () => getByTargetType(params),
    enabled: !!params.target_type,
  });
};

export const useGetCommissionGroupByEmployee = (employeeId?: number) => {
  return useQuery({
    queryKey: ["commission-group-list", "employee", employeeId],
    queryFn: () => getByEmployee(employeeId!),
    enabled: !!employeeId,
  });
};

export const useGetEmployeeCommissionSettings = (
  employeeId: number | null | undefined,
  targetType?: number
) => {
  return useQuery({
    queryKey: ["employee-commission-settings", employeeId, targetType],
    queryFn: () => getEmployeeCommissionSettings(employeeId!, targetType),
    enabled: !!employeeId,
  });
};

export const useDeleteCommissionGroup = () => {
  return useMutation({
    mutationFn: deleteCommissionGroup,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["commission-group-list"] });
      queryClient.invalidateQueries({ queryKey: ["employee-commission-settings"] });
    },
  });
};

export const useUpdateEmployeeCommission = () => {
  return useMutation({
    mutationFn: updateEmployeeCommission,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["commission-group-list"] });
      queryClient.invalidateQueries({ queryKey: ["employee-commission-settings"] });
    },
  });
};

export const useUpdateGroupCommission = () => {
  return useMutation({
    mutationFn: updateGroupCommission,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["commission-group-list"] });
      queryClient.invalidateQueries({ queryKey: ["employee-commission-settings"] });
    },
  });
};

export const useQuickUpdateCommission = () => {
  return useMutation({
    mutationFn: quickUpdateCommission,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["commission-group-list"] });
      queryClient.invalidateQueries({ queryKey: ["employee-commission-settings"] });
    },
  });
};
