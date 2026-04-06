import {
  createGroup,
  deleteGroup,
  getGroupById,
  GroupCreateBody,
  GroupSearchParams,
  searchGroups,
  updateGroup,
} from "@/lib/api/group";
import { useInfiniteQuery, useMutation, useQuery } from "@tanstack/react-query";

export const useGroupsQuery = (params: GroupSearchParams) => {
  return useInfiniteQuery({
    queryKey: ["groups", params],
    queryFn: ({ pageParam }) =>
      searchGroups({
        ...params,
        page_index: pageParam,
        page_size: params.page_size || 20,
      }),
    getNextPageParam: (lastPage) => {
      const nextPage = lastPage.pageIndex + 1;
      const totalPages = Math.ceil(lastPage.totalCount / lastPage.pageSize);
      return nextPage < totalPages ? nextPage : undefined;
    },
    initialPageParam: 0,
  });
};

export const useCreateGroup = () => {
  return useMutation({
    mutationKey: ["create-group"],
    mutationFn: createGroup,
  });
};

export const useUpdateGroup = () => {
  return useMutation({
    mutationKey: ["update-group"],
    mutationFn: ({ id, body }: { id: number; body: GroupCreateBody }) =>
      updateGroup(id, body),
  });
};

export const useDeleteGroup = () => {
  return useMutation({
    mutationKey: ["delete-group"],
    mutationFn: deleteGroup,
  });
};

export const useGetGroupById = (id: number) => {
  return useQuery({
    queryKey: ["get-group-by-id", id],
    queryFn: () => getGroupById(id),
  });
};
