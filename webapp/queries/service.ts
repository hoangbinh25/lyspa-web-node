import {
  createService,
  deleteService,
  getDetail,
  getList,
  getServiceDetailById,
  IServiceDetail,
  IServiceListQuery,
  updateService,
} from "@/lib/api/service";
import { useInfiniteQuery, useMutation, useQuery } from "@tanstack/react-query";
import { queryClient } from ".";
import { ImageEntity, uploadImageByEntity } from "@/lib/api/common";

export const useGetServiceList = (
  params: Partial<IServiceListQuery>,
  options?: { enabled?: boolean },
) => {
  return useInfiniteQuery({
    queryKey: ["service-list", params],
    queryFn: ({ pageParam }) => getList({ ...params, page_index: pageParam }),
    getNextPageParam: (lastPage) =>
      lastPage.page_index < lastPage.total_pages
        ? lastPage.page_index + 1
        : undefined,
    initialPageParam: 1,
    enabled: options?.enabled ?? true,
  });
};

export const useGetServiceDetail = (id?: number) => {
  return useQuery({
    queryKey: ["service-detail", id],
    queryFn: () => getDetail(id),
    enabled: !!id,
  });
};

export const useGetServiceDetailById = (id?: number) => {
  return useQuery<IServiceDetail>({
    queryKey: ["service-detail-by-id", id],
    queryFn: () => getServiceDetailById(id),
    enabled: !!id,
  });
};

export const useCreateService = () => {
  return useMutation({
    mutationFn: createService,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["service-list"] });
    },
  });
};

export const useUpdateService = () => {
  return useMutation({
    mutationFn: updateService,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["service-list"] });
    },
  });
};

export const useDeleteService = () => {
  return useMutation({
    mutationFn: deleteService,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["service-list"] });
    },
  });
};

export const useUploadServiceImage = () => {
  return useMutation({
    mutationKey: ["upload-service-image"],
    mutationFn: (data: { entity_id?: string; files: File[] }) =>
      uploadImageByEntity({
        entity_type: ImageEntity.Service,
        entity_id: data.entity_id || "",
        files: data.files,
      }),
  });
};
