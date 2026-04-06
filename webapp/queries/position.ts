import { useMutation, useQuery } from "@tanstack/react-query";
import { queryClient } from "./";
import { createPosition, getList } from "@/lib/api/position";

export const useGetListPosition = () => {
  return useQuery({
    queryKey: ["position-list"],
    queryFn: () => getList(),
    retry: false,
  });
};

export const useCreatePosition = () => {
  return useMutation({
    mutationFn: createPosition,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["position-list"] });
    },
  });
};
