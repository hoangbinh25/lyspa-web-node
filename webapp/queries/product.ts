import { useInfiniteQuery, useMutation, useQuery } from "@tanstack/react-query";
import { queryClient } from ".";
import {
  createProduct,
  getDetail,
  getList,
  updateProduct,
  type IGetProductDetailResponse,
} from "@/lib/api/product";
import type { IProductListQuery } from "@/lib/api/product";
import { ImageEntity, uploadImageByEntity } from "@/lib/api/common";

export const useGetListProduct = (
  params: Partial<IProductListQuery>,
  options?: { enabled?: boolean }
) => {
  return useInfiniteQuery({
    queryKey: ["product-list", params],
    queryFn: ({ pageParam = 1 }) =>
      getList({ ...params, page_index: pageParam }),
    getNextPageParam: (lastPage) => lastPage.page_index + 1,
    getPreviousPageParam: (firstPage) => firstPage.page_index - 1,
    initialPageParam: 1,
    refetchOnWindowFocus: false,
    enabled: options?.enabled,
  });
};

export const useCreateProduct = () => {
  return useMutation({
    mutationFn: createProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["product-list"] });
    },
  });
};

export const useUpdateProduct = () => {
  return useMutation({
    mutationFn: updateProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["product-list"] });
    },
  });
};

export const useGetProduct = (id: number) => {
  return useQuery({
    queryKey: ["product", id],
    queryFn: () => getDetail(id),
    enabled: !!id,
  });
};

export const useGetProductDetail = (id?: number) => {
  return useQuery<IGetProductDetailResponse>({
    queryKey: ["product-detail", id],
    queryFn: () => getDetail(id!),
    enabled: !!id,
  });
};

export const useUploadProductImage = () => {
  return useMutation({
    mutationKey: ["upload-product-image"],
    mutationFn: (data: { entity_id?: string; files: File[] }) =>
      uploadImageByEntity({
        entity_type: ImageEntity.Product,
        entity_id: data.entity_id || "0",
        files: data.files,
      }),
  });
};
