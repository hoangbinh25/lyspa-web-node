import {
  cancelOrder,
  completeOrder,
  completeOrderDraft,
  confirmOrderDraft,
  createOrder,
  createOrderDraft,
  addOrderItem,
  deleteOrderItem,
  exportOrderData,
  exportCommissionReport,
  exportProductData,
  exportStockData,
  exportVouchersUsed,
  getOrderProcessingStatus,
  patchOrderItems,
  patchOrderPayments,
  patchOrderVoucherItems,
  recalculateOrder,
  getDetail,
  getDebtRemaining,
  getList,
  getOverviewData,
  ICompleteOrderBody,
  ICompleteDraftOrderBody,
  ICreateOrder,
  ICreateDraftOrderBody,
  IOrderItemCreateBody,
  IOrderItemUpdateBody,
  IOrderItemsPatchBody,
  IOrderPaymentsPatchBody,
  IOrderPaymentCreateBody,
  IOrderPaymentUpdateBody,
  IOrderVoucherInfo,
  IOrderProcessingStatus,
  IOrderRecalculateBody,
  IOrderFullUpdateBody,
  IUpdateDraftOrderBody,
  IUpdateDebtBody,
  IUpdateDebtResponse,
  IOrderOverviewData,
  IOrderOverviewParams,
  IOrderSearchParams,
  ICommissionExportParams,
  updateOrderFull,
  updateOrderItem,
  updateOrderDraft,
  updateOrderDebt,
  addOrderPayment,
  updateOrderPayment,
  addOrderVouchers,
  adjustOrder,
  getOrderAdjustmentHistory,
  IOrderAdjustmentRequest,
} from "@/lib/api/order";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
} from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { queryClient } from ".";
import {
  getCustomerVoucherUsageHistory,
  getOrderCompleted,
  getPaymentHistory,
  ICustomerVoucherUsageHistory,
  ICustomerVoucherUsageHistoryParams,
  IOrderCompleted,
  IPaymentHistory,
  IOrderCompletedParams,
} from "@/lib/api/transaction-history";

const invalidateOrderQueries = (orderId?: number) => {
  if (orderId) {
    queryClient.invalidateQueries({
      queryKey: ["order-detail", orderId],
    });
    queryClient.invalidateQueries({
      queryKey: ["order-debt-remaining", orderId],
    });
    queryClient.invalidateQueries({
      queryKey: ["order-adjustment-history", orderId],
    });
  }

  queryClient.invalidateQueries({
    queryKey: ["list-orders"],
  });
  queryClient.invalidateQueries({
    queryKey: ["list-orders-page"],
  });
  queryClient.invalidateQueries({
    queryKey: ["orderOverview"],
  });
  queryClient.invalidateQueries({
    queryKey: ["orderCompleted"],
  });
  queryClient.invalidateQueries({
    queryKey: ["paymentHistory"],
  });
  queryClient.invalidateQueries({
    queryKey: ["customerVoucherUsageHistory"],
  });
  queryClient.invalidateQueries({
    queryKey: ["used-vouchers"],
  });
  queryClient.invalidateQueries({
    queryKey: ["customer-vouchers"],
  });
  queryClient.invalidateQueries({
    queryKey: ["customer-voucher"],
  });
  queryClient.invalidateQueries({
    queryKey: ["overview-voucher-used"],
  });
  queryClient.invalidateQueries({
    queryKey: ["voucher-overview"],
  });
  queryClient.invalidateQueries({
    queryKey: ["voucher-statistics"],
  });
  queryClient.invalidateQueries({
    queryKey: ["order-adjustment-history"],
  });
};

export const useCreateOrder = () => {
  return useMutation({
    mutationFn: (order: ICreateOrder) => createOrder(order),
    onSuccess: () => {
      toast.success("Tạo đơn hàng thành công!");
      queryClient.invalidateQueries({
        queryKey: ["order-list"],
      });
    },

    onError: (error) => {
      toast.error("Tạo đơn hàng thất bại!");
    },
  });
};

type CreateDraftPayload = { data: ICreateDraftOrderBody; silent?: boolean };
type UpdateDraftPayload = { id: number; data: IUpdateDraftOrderBody; silent?: boolean };

export const useCreateOrderDraft = () => {
  return useMutation({
    mutationKey: ["create-order-draft"],
    mutationFn: ({ data }: CreateDraftPayload) => createOrderDraft(data),
    onSuccess: (_res, variables) => {
      if (!variables?.silent) {
        toast.success("Tạo nháp đơn hàng thành công!");
      }
      queryClient.invalidateQueries({
        queryKey: ["list-orders"],
      });
    },
    onError: (_error, variables) => {
      if (!variables?.silent) {
        toast.error("Tạo nháp đơn hàng thất bại!");
      }
    },
  });
};

export const useUpdateOrderDraft = () => {
  return useMutation({
    mutationKey: ["update-order-draft"],
    mutationFn: ({ id, data }: UpdateDraftPayload) => updateOrderDraft(id, data),
    onSuccess: (_res, variables) => {
      if (!variables?.silent) {
        toast.success("Cập nhật nháp đơn hàng thành công!");
      }
      if (variables?.id) {
        queryClient.invalidateQueries({
          queryKey: ["order-detail", variables.id],
        });
      }
    },
    onError: (_error, variables) => {
      if (!variables?.silent) {
        toast.error("Cập nhật nháp đơn hàng thất bại!");
      }
    },
  });
};

export const useConfirmOrderDraft = () => {
  return useMutation({
    mutationKey: ["confirm-order-draft"],
    mutationFn: ({ id, data }: { id: number; data: IUpdateDraftOrderBody }) =>
      confirmOrderDraft(id, data),
  });
};

export const usePatchOrderItems = () => {
  return useMutation({
    mutationKey: ["patch-order-items"],
    mutationFn: ({ id, data }: { id: number; data: IOrderItemsPatchBody }) =>
      patchOrderItems(id, data),
  });
};

export const usePatchOrderPayments = () => {
  return useMutation({
    mutationKey: ["patch-order-payments"],
    mutationFn: ({ id, data }: { id: number; data: IOrderPaymentsPatchBody }) =>
      patchOrderPayments(id, data),
  });
};

export const useAddOrderPayment = () => {
  return useMutation({
    mutationKey: ["add-order-payment"],
    mutationFn: ({ id, data }: { id: number; data: IOrderPaymentCreateBody }) =>
      addOrderPayment(id, data),
  });
};

export const useUpdateOrderPayment = () => {
  return useMutation({
    mutationKey: ["update-order-payment"],
    mutationFn: ({
      id,
      paymentId,
      data,
    }: {
      id: number;
      paymentId: number;
      data: IOrderPaymentUpdateBody;
    }) => updateOrderPayment(id, paymentId, data),
  });
};

export const useAddOrderVouchers = () => {
  return useMutation({
    mutationKey: ["add-order-vouchers"],
    mutationFn: ({ id, data }: { id: number; data: IOrderVoucherInfo }) =>
      addOrderVouchers(id, data),
    onSuccess: (_, variables) => {
      invalidateOrderQueries(variables.id);
    },
  });
};

export const usePatchOrderVoucherItems = () => {
  return useMutation({
    mutationKey: ["patch-order-voucher-items"],
    mutationFn: ({ id, data }: { id: number; data: IOrderItemsPatchBody }) =>
      patchOrderVoucherItems(id, data),
  });
};

export const useRecalculateOrder = () => {
  return useMutation({
    mutationKey: ["recalculate-order"],
    mutationFn: ({ id, data }: { id: number; data: IOrderRecalculateBody }) =>
      recalculateOrder(id, data),
  });
};

export const useOrderProcessingStatus = (id: number) => {
  const [isVisible, setIsVisible] = useState(
    typeof document === "undefined" ? true : !document.hidden,
  );

  useEffect(() => {
    if (typeof document === "undefined") return;
    const handler = () => setIsVisible(!document.hidden);
    document.addEventListener("visibilitychange", handler);
    return () => document.removeEventListener("visibilitychange", handler);
  }, []);

  return useQuery<IOrderProcessingStatus>({
    queryKey: ["order-processing-status", id],
    queryFn: () => getOrderProcessingStatus(id),
    enabled: !!id && isVisible,
    refetchInterval: isVisible ? 1500 : false,
  });
};

export const useAddOrderItem = () => {
  return useMutation({
    mutationKey: ["add-order-item"],
    mutationFn: ({ id, data }: { id: number; data: IOrderItemCreateBody }) => addOrderItem(id, data),
    onSuccess: (_res, variables) => {
      invalidateOrderQueries(variables?.id)
    },
  });
};

export const useUpdateOrderItem = () => {
  return useMutation({
    mutationKey: ["update-order-item"],
    mutationFn: ({ id, itemId, data }: { id: number; itemId: number; data: IOrderItemUpdateBody }) =>
      updateOrderItem(id, itemId, data),
    onSuccess: (_res, variables) => {
      invalidateOrderQueries(variables?.id)
    },
  });
};

export const useAdjustOrder = () => {
  return useMutation({
    mutationKey: ["adjust-order"],
    mutationFn: ({ id, data }: { id: number; data: IOrderAdjustmentRequest }) =>
      adjustOrder(id, data),
    onSuccess: (_res, variables) => {
      invalidateOrderQueries(variables?.id);
    },
  });
};

export const useGetOrderAdjustmentHistory = (
  id?: number,
  options?: { enabled?: boolean }
) => {
  return useQuery({
    queryKey: ["order-adjustment-history", id],
    queryFn: () => getOrderAdjustmentHistory(id as number),
    enabled: Boolean(id) && (options?.enabled ?? true),
  });
};

export const useDeleteOrderItem = () => {
  return useMutation({
    mutationKey: ["delete-order-item"],
    mutationFn: ({ id, itemId }: { id: number; itemId: number }) => deleteOrderItem(id, itemId),
    onSuccess: (_res, variables) => {
      invalidateOrderQueries(variables?.id);
    },
  });
};

export const useCompleteOrderDraft = () => {
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: ICompleteDraftOrderBody }) =>
      completeOrderDraft(id, data),
    onSuccess: (_res, variables) => {
      toast.success("Hoàn thành đơn hàng thành công!");
      invalidateOrderQueries(variables?.id);
    },
    onError: () => {
      toast.error("Hoàn thành đơn hàng thất bại!");
    },
  });
};

export const useGetOrderList = (params: Partial<IOrderSearchParams>) => {
  return useInfiniteQuery({
    queryKey: ["list-orders", params],
    queryFn: ({ pageParam = 1 }) =>
      getList({ ...params, page_index: pageParam }),
    getNextPageParam: (lastPage) => {
      if (lastPage.page_index >= lastPage.total_pages) {
        return undefined;
      }
      return lastPage.page_index + 1;
    },
    initialPageParam: 1,
  });
};

export const useGetOrderListPage = (params: Partial<IOrderSearchParams>) => {
  const enabled = params.customer_id !== undefined ? Boolean(params.customer_id) : true;
  return useQuery({
    queryKey: ["list-orders-page", params],
    queryFn: () => getList(params),
    enabled,
  });
};

export const useGetOrderDetail = (id: number) => {
  return useQuery({
    queryKey: ["order-detail", id],
    queryFn: () => getDetail(id),
    enabled: !!id,
  });
};

type UpdateOrderPayload = { id: number; data: IOrderFullUpdateBody; silent?: boolean }

export const useUpdateOrder = () => {
  return useMutation({
    mutationKey: ["update-order"],
    mutationFn: ({ id, data }: UpdateOrderPayload) => updateOrderFull(id, data),
    onSuccess: (_, variables) => {
      if (!variables?.silent) {
        toast.success("Cập nhật đơn hàng thành công!");
      }
      invalidateOrderQueries(variables?.id);
    },

    onError: (_error, variables) => {
      if (!variables?.silent) {
        toast.error("Cập nhật đơn hàng thất bại!");
      }
    },
  });
};

export const useCancelOrder = (id: number) => {
  return useMutation({
    mutationFn: () => cancelOrder(id),
    onSuccess: () => {
      toast.success("Hủy đơn hàng thành công!");
      queryClient.invalidateQueries({
        queryKey: ["order-detail", id],
      });
      queryClient.invalidateQueries({
        queryKey: ["list-orders"],
      });
    },

    onError: (error) => {
      toast.error("Hủy đơn hàng thất bại!");
    },
  });
};

type CompleteOrderPayload = {
  id: number;
  data: ICompleteOrderBody;
  silent?: boolean;
};

export const useCompleteOrder = () => {
  return useMutation({
    mutationFn: ({ id, data }: CompleteOrderPayload) => completeOrder(id, data),
    onSuccess: (_, variables) => {
      if (!variables?.silent) {
        toast.success("Hoàn thành đơn hàng thành công!");
      }
      invalidateOrderQueries(variables?.id);
    },

    onError: (_error, variables) => {
      if (!variables?.silent) {
        toast.error("Hoàn thành đơn hàng thất bại!");
      }
    },
  });
};

export const useOrderOverview = (params: Partial<IOrderOverviewParams>) => {
  return useQuery<IOrderOverviewData>({
    queryKey: ["orderOverview", JSON.stringify(params)],
    queryFn: () => getOverviewData(params),
    enabled: Boolean(params.branch_id),
  })
}

export const useExportOrderData = () => {
  return useMutation({
    mutationFn: (params: { branch_id?: number } = {}) => exportOrderData(params),
    onError: () => {
      toast.error("Xuất Excel đơn hàng thất bại!");
    },
  });
};

export const useExportProductData = () => {
  return useMutation({
    mutationFn: () => exportProductData(),
    onError: () => {
      toast.error("Xuất Excel sản phẩm thất bại!");
    },
  });
};

export const useExportStockData = () => {
  return useMutation({
    mutationFn: (params: {
      branch_id?: number;
      text_search?: string;
      from_date?: string;
      to_date?: string;
      month?: number;
      year?: number;
    } = {}) => exportStockData(params),
    onError: () => {
      toast.error("Xuất Excel tồn kho thất bại!");
    },
  });
};

export const useExportVouchersUsed = () => {
  return useMutation({
    mutationFn: () => exportVouchersUsed(),
    onError: () => {
      toast.error("Xuất Excel thẻ đã sử dụng thất bại!");
    },
  });
};

export const useExportCommissionReport = () => {
  return useMutation({
    mutationFn: (params: ICommissionExportParams) => exportCommissionReport(params),
    onError: () => {
      toast.error("Xuất Excel hoa hồng thất bại!");
    },
  });
};

export const useUpdateOrderDebt = () => {
  return useMutation({
    mutationKey: ["update-order-debt"],
    mutationFn: ({ id, data }: { id: number; data: IUpdateDebtBody }) =>
      updateOrderDebt(id, data),
    onSuccess: (_res, variables) => {
      toast.success("Cập nhật công nợ thành công!");
      invalidateOrderQueries(variables?.id);
    },
    onError: (error: any) => {
      toast.error("Cập nhật công nợ thất bại!");
    },
  });
};

export const useGetDebtRemaining = (id?: number) => {
  return useQuery<IUpdateDebtResponse>({
    queryKey: ["order-debt-remaining", id],
    queryFn: () => getDebtRemaining(id as number),
    enabled: !!id,
  });
};

export const useOrderCompleted = (
  params: IOrderCompletedParams,
  options?: { enabled?: boolean },
) => {
  return useQuery<IOrderCompleted>({
    queryKey: ["orderCompleted", params],
    queryFn: () => getOrderCompleted(params),
    enabled: Boolean(params.customer_id),
    ...options,
  })
}

export const usePaymentHistory = (
  params: Partial<IPaymentHistory>,
  options?: { enabled?: boolean },
) => {
  return useQuery<IPaymentHistory>({
    queryKey: ["paymentHistory", params],
    queryFn: () => getPaymentHistory(params),
    enabled: Boolean(params.customer_id),
    ...options,
  })
}

export const useCustomerVoucherUsageHistory = (
  params: ICustomerVoucherUsageHistoryParams,
  options?: { enabled?: boolean },
) => {
  return useQuery<ICustomerVoucherUsageHistory>({
    queryKey: ["customerVoucherUsageHistory", params],
    queryFn: () => getCustomerVoucherUsageHistory(params),
    enabled: Boolean(params.customer_id) && (options?.enabled ?? true),
  })
}
