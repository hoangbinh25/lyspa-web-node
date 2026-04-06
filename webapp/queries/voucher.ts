import {
  createVoucher,
  deleteVoucher,
  getCustomerVoucherById,
  getListVoucher,
  getListVouchersByCustomer,
  getOverviewVoucherUsed,
  getUnUsedVouchers,
  getUsedVouchers,
  getVoucherById,
  getVoucherOverview,
  getVoucherStatistics,
  getVoucherTypes,
  ICustomerVoucherParams,
  IQueryUnUsedVoucher,
  IQueryUsedVoucher,
  IQueryVoucher,
  provideToCustomer,
  updateStatusCustomerVoucher,
  updateCustomerVoucher,
  updateVoucher,
} from "@/lib/api/voucher";
import { useInfiniteQuery, useMutation, useQuery } from "@tanstack/react-query";
import { queryClient } from "@/queries";

interface UsedVoucherQueryOptions {
  enabled?: boolean;
}

interface VoucherQueryOptions {
  enabled?: boolean;
}

export const useGetVouchers = (params: Partial<IQueryVoucher>) => {
  return useInfiniteQuery({
    queryKey: ["vouchers", params],
    queryFn: ({ pageParam }) => {
      return getListVoucher({
        ...params,
        page_index: pageParam,
        page_size: params.page_size || 10,
      });
    },
    getNextPageParam: (lastPage) => lastPage.page_index + 1,
    initialPageParam: 1,
  });
};

export const useGetUnUsedVouchers = (params: Partial<IQueryUnUsedVoucher>) => {
  return useInfiniteQuery({
    queryKey: ["un-used-vouchers", params],
    queryFn: ({ pageParam }) =>
      getUnUsedVouchers({
        ...params,
        page_index: pageParam,
        page_size: params.page_size || 10,
      }),
    getNextPageParam: (lastPage) => lastPage?.page_index + 1,
    initialPageParam: 1,
    // enabled: !!params,
  });
};

export const useGetVoucherType = () => {
  return useQuery({
    queryKey: ["voucher-type"],
    queryFn: () => getVoucherTypes(),
  });
};

export const useGetVoucherStatistics = () => {
  return useQuery({
    queryKey: ["voucher-statistics"],
    queryFn: () => getVoucherStatistics(),
  });
};

export const useGetVoucherOverview = () => {
  return useQuery({
    queryKey: ["voucher-overview"],
    queryFn: () => getVoucherOverview(),
  });
};

export const useGetUsedVouchers = (
  params: Partial<IQueryUsedVoucher>,
  options?: UsedVoucherQueryOptions
) => {
  return useInfiniteQuery({
    queryKey: ["used-vouchers", params],
    queryFn: ({ pageParam }) =>
      getUsedVouchers({
        ...params,
        page_index: pageParam,
        page_size: params.page_size || 10,
      }),
    getNextPageParam: (lastPage) => lastPage?.page_index + 1,
    initialPageParam: 1,
    enabled: options?.enabled ?? true,
  });
};

export const useCreateVoucher = () => {
  return useMutation({
    mutationKey: ["create-voucher"],
    mutationFn: createVoucher,
  });
};

export const useUpdateVoucher = () => {
  return useMutation({
    mutationKey: ["update-voucher"],
    mutationFn: updateVoucher,
  });
};

export const useDeleteVoucher = () => {
  return useMutation({
    mutationKey: ["delete-voucher"],
    mutationFn: deleteVoucher,
  });
};

export const useProvideVoucher = () => {
  return useMutation({
    mutationKey: ["provide-voucher"],
    mutationFn: provideToCustomer,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["used-vouchers"] }),
        queryClient.invalidateQueries({ queryKey: ["customer-vouchers"] }),
        queryClient.invalidateQueries({ queryKey: ["overview-voucher-used"] }),
        queryClient.invalidateQueries({ queryKey: ["voucher-overview"] }),
        queryClient.invalidateQueries({ queryKey: ["voucher-statistics"] }),
      ]);
    },
  });
};

export const useUpdateCustomerVoucher = () => {
  return useMutation({
    mutationKey: ["update-customer-voucher"],
    mutationFn: ({
      id,
      body,
    }: {
      id: number;
      body: Parameters<typeof updateCustomerVoucher>[1];
    }) => updateCustomerVoucher(id, body),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["used-vouchers"] }),
        queryClient.invalidateQueries({ queryKey: ["customer-vouchers"] }),
        queryClient.invalidateQueries({ queryKey: ["overview-voucher-used"] }),
        queryClient.invalidateQueries({ queryKey: ["voucher-overview"] }),
        queryClient.invalidateQueries({ queryKey: ["voucher-statistics"] }),
      ]);
    },
  });
};

export const useGetVoucherById = (id: number, options?: VoucherQueryOptions) => {
  return useQuery({
    queryKey: ["voucher", id],
    queryFn: () => getVoucherById(id),
    enabled: (options?.enabled ?? true) && !!id,
  });
};

export const useGetCustomerVoucherById = (
  id: number,
  options?: VoucherQueryOptions
) => {
  return useQuery({
    queryKey: ["customer-voucher", id],
    queryFn: () => getCustomerVoucherById(id),
    enabled: (options?.enabled ?? true) && !!id,
  });
};

export const useUpdateStatusCustomerVoucher = () => {
  return useMutation({
    mutationKey: ["update-status-customer-voucher"],
    mutationFn: updateStatusCustomerVoucher,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["used-vouchers"] }),
        queryClient.invalidateQueries({ queryKey: ["customer-vouchers"] }),
        queryClient.invalidateQueries({ queryKey: ["overview-voucher-used"] }),
        queryClient.invalidateQueries({ queryKey: ["voucher-overview"] }),
        queryClient.invalidateQueries({ queryKey: ["voucher-statistics"] }),
      ]);
    },
  });
};

export const useGetOverviewVoucherUsed = () => {
  return useQuery({
    queryKey: ["overview-voucher-used"],
    queryFn: () => getOverviewVoucherUsed(),
  });
};

export const useGetCustomerVouchers = (
  customerId: number,
  params: ICustomerVoucherParams = {}
) => {
  return useQuery({
    queryKey: ["customer-vouchers", customerId, params],
    queryFn: () => getListVouchersByCustomer(customerId, params),
    enabled: !!customerId,
  });
};
