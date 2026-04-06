import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import {
  getActivityLogs,
  type IActivityLogParams,
} from "@/lib/api/activity-log";

export const useActivityLogs = (params: IActivityLogParams = {}) => {
  return useQuery({
    queryKey: ["activity-logs", params],
    queryFn: () => getActivityLogs(params),
    placeholderData: (previousData) => previousData,
  });
};

export const useInfiniteActivityLogs = (
  params: Omit<IActivityLogParams, "pageIndex"> = {}
) => {
  return useInfiniteQuery({
    queryKey: ["activity-logs-infinite", params],
    queryFn: ({ pageParam = 1 }) =>
      getActivityLogs({
        ...params,
        pageIndex: pageParam,
        pageSize: params.pageSize || 20,
      }),
    getNextPageParam: (lastPage) => {
      if (lastPage.pageIndex < lastPage.totalPages) {
        return lastPage.pageIndex + 1;
      }
      return undefined;
    },
    initialPageParam: 1,
  });
};
