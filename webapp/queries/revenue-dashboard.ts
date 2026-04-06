import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getTopBranches,
  getRevenueTarget,
  getRevenueMetrics,
  getRevenueOverview,
  createRevenueTarget,
  getRecentActivities,
  getTopProducts,
  getTopServices,
  getEmployeeRevenueReport,
  getEmployeeRevenueDetail,
  type IBranchRevenue,
  type IRevenueTarget,
  type IRevenueMetrics,
  type IRevenueOverview,
  type IRevenueOverviewParams,
  type ICreateRevenueTarget,
  type IRecentActivity,
  type ITopProduct,
  type ITopService,
  type IRevenueEmployeeReportParams,
  type IRevenueEmployeeReportRow,
  type IRevenueEmployeeDetail,
} from "@/lib/api/revenue-dashboard";

// Hook to get top branches by revenue
export const useGetTopBranches = (topN: number = 10) => {
  return useQuery<IBranchRevenue[]>({
    queryKey: ["topBranches", topN],
    queryFn: () => getTopBranches(topN),
  });
};

// Hook to get revenue target
export const useGetRevenueTarget = () => {
  return useQuery<IRevenueTarget>({
    queryKey: ["revenueTarget"],
    queryFn: getRevenueTarget,
  });
};

// Hook to get revenue metrics
export const useGetRevenueMetrics = () => {
  return useQuery<IRevenueMetrics>({
    queryKey: ["revenueMetrics"],
    queryFn: getRevenueMetrics,
  });
};

// Hook to get revenue overview
export const useGetRevenueOverview = (params?: IRevenueOverviewParams) => {
  return useQuery<IRevenueOverview>({
    queryKey: ["revenueOverview", params],
    queryFn: () => getRevenueOverview(params),
  });
};

export const useCreateRevenueTarget = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createRevenueTarget,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["revenueTarget"] });
      queryClient.invalidateQueries({ queryKey: ["revenueOverview"] });
    },
  });
};

// Hook to get recent activities
export const useGetRecentActivities = (count: number = 20) => {
  return useQuery<IRecentActivity[]>({
    queryKey: ["recentActivities", count],
    queryFn: () => getRecentActivities(count),
  });
};

export const useGetTopServices = (topN: number = 10) => {
  return useQuery<ITopService[]>({
    queryKey: ["topServices", topN],
    queryFn: () => getTopServices(topN),
  });
};

export const useGetTopProducts = (topN: number = 10) => {
  return useQuery<ITopProduct[]>({
    queryKey: ["topProducts", topN],
    queryFn: () => getTopProducts(topN),
  });
};

export const useGetEmployeeRevenueReport = (
  params?: IRevenueEmployeeReportParams,
  options?: { enabled?: boolean },
) => {
  return useQuery<IRevenueEmployeeReportRow[]>({
    queryKey: ["employeeRevenueReport", params],
    queryFn: () => getEmployeeRevenueReport(params),
    enabled: options?.enabled ?? true,
  });
};

export const useGetEmployeeRevenueDetail = (
  employeeId?: number,
  params?: IRevenueEmployeeReportParams,
  options?: { enabled?: boolean },
) => {
  return useQuery<IRevenueEmployeeDetail>({
    queryKey: ["employeeRevenueDetail", employeeId, params],
    queryFn: () => getEmployeeRevenueDetail(employeeId as number, params),
    enabled: (options?.enabled ?? true) && !!employeeId,
  });
};
