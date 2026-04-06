import {
  createProductGroup,
  deleteProductGroup,
  getList,
  updateProductGroup,
} from "@/lib/api/product-group";
import { useMutation, useQuery } from "@tanstack/react-query";
import { queryClient } from "./";

export const useGetListProductGroup = () => {
  return useQuery({
    queryKey: ["product-group-list"],
    queryFn: () => getList(),
  });
};

export const useCreateProductGroup = () => {
  return useMutation({
    mutationFn: createProductGroup,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["product-group-list"] });
      queryClient.invalidateQueries({ queryKey: ["product-list"] });
    },
  });
};

export const useUpdateProductGroup = () => {
  return useMutation({
    mutationFn: updateProductGroup,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["product-group-list"] });
      queryClient.invalidateQueries({ queryKey: ["product-list"] });
    },
  });
};

export const useDeleteProductGroup = () => {
  return useMutation({
    mutationFn: deleteProductGroup,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["product-group-list"] });
      queryClient.invalidateQueries({ queryKey: ["product-list"] });
    },
  });
};
