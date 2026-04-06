import {
  createServiceType,
  deleteServiceType,
  getServiceTypeList,
  updateServiceType,
} from "@/lib/api/service-type";
import { useMutation, useQuery } from "@tanstack/react-query";
import { queryClient } from ".";

export const useGetServiceTypeList = () => {
  return useQuery({
    queryKey: ["service-type-list"],
    queryFn: () => getServiceTypeList(),
  });
};

export const useCreateServiceType = () => {
  return useMutation({
    mutationKey: ["create-service-type"],
    mutationFn: createServiceType,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["service-type-list"] });
      queryClient.invalidateQueries({ queryKey: ["service-list"] });
    },
  });
};

export const useUpdateServiceType = () => {
  return useMutation({
    mutationKey: ["update-service-type"],
    mutationFn: updateServiceType,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["service-type-list"] });
      queryClient.invalidateQueries({ queryKey: ["service-list"] });
    },
  });
};

export const useDeleteServiceType = () => {
  return useMutation({
    mutationKey: ["delete-service-type"],
    mutationFn: deleteServiceType,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["service-type-list"] });
      queryClient.invalidateQueries({ queryKey: ["service-list"] });
    },
  });
};
