import { useInfiniteQuery, useQuery } from "@tanstack/react-query"
import {
  getCommissionSummary,
  getEmployeeCommissions,
  getEmployeeCommissionOrders,
  getCommissionChartData,
  getBranchAnalysis,
  type CommissionReportParams,
} from "@/lib/api/commission-report"

export const useGetCommissionSummary = (params?: CommissionReportParams) => {
  return useQuery({
    queryKey: ["commission-summary", params],
    queryFn: () => getCommissionSummary(params),
    staleTime: 5 * 60 * 1000,
  })
}

export const useGetEmployeeCommissions = (params?: CommissionReportParams) => {
  return useQuery({
    queryKey: ["employee-commissions", params],
    queryFn: () => getEmployeeCommissions(params),
    staleTime: 5 * 60 * 1000,
  })
}

export const useGetEmployeeCommissionsInfinite = (params?: CommissionReportParams) => {
  return useInfiniteQuery({
    queryKey: ["employee-commissions-infinite", params],
    queryFn: ({ pageParam = 1 }) =>
      getEmployeeCommissions({
        ...params,
        page_index: pageParam,
      }),
    getNextPageParam: (lastPage) => {
      if (lastPage.page_index >= lastPage.total_pages) {
        return undefined
      }
      return lastPage.page_index + 1
    },
    initialPageParam: 1,
    staleTime: 5 * 60 * 1000,
  })
}

export const useGetEmployeeCommissionOrders = (
  employeeId?: number,
  params?: CommissionReportParams,
  enabled = true,
) => {
  return useQuery({
    queryKey: ["employee-commission-orders", employeeId, params],
    queryFn: () => getEmployeeCommissionOrders(employeeId as number, params),
    enabled: enabled && !!employeeId,
    staleTime: 5 * 60 * 1000,
  })
}

export const useGetCommissionChartData = (params?: CommissionReportParams) => {
  return useQuery({
    queryKey: ["commission-chart", params],
    queryFn: () => getCommissionChartData(params),
    staleTime: 5 * 60 * 1000,
  })
}

export const useGetBranchAnalysis = (params?: CommissionReportParams) => {
  return useQuery({
    queryKey: ["branch-analysis", params],
    queryFn: () => getBranchAnalysis(params),
    staleTime: 5 * 60 * 1000,
  })
}
