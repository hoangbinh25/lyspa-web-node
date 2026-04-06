"use client";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import CancelOrderModal from "@/components/modals/cancel-order-modal";
import { useOrderForm } from "@/contexts/order-form-context";
import { useBranch } from "@/contexts/branch-context";
import { cancelOrder as cancelOrderRequest, IOrderListItem, IOrderSearchParams } from "@/lib/api/order";
import { OrderStatus, OrderStatusLabel } from "@/lib/types/enum";
import { getDateTime } from "@/lib/utils/time";
import { queryClient } from "@/queries";
import { useGetOrderList } from "@/queries/order";
import { Check, ChevronDown, Search, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

interface PendingOrdersDropdownProps {
  onOrderSelect: (order: IOrderListItem) => void;
  selectedOrderId?: number;
  onOrdersCancelled?: (orderIds: number[]) => void;
}

export function PendingOrdersDropdown({
  onOrderSelect,
  selectedOrderId,
  onOrdersCancelled,
}: PendingOrdersDropdownProps) {
  const [searchParams, setSearchParams] = useState<Partial<IOrderSearchParams>>(
    {
      statuses: [OrderStatus.Processing],
      page_size: 20,
      page_index: 1,
      text_search: "",
      // debt_status: DebtStatus.No,
    }
  );
  const { state, reset } = useOrderForm();
  const { selectedBranchId } = useBranch();

  const [isOpen, setIsOpen] = useState(false);
  const [selectedPendingOrderIds, setSelectedPendingOrderIds] = useState<Set<number>>(new Set());
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isBulkCancelling, setIsBulkCancelling] = useState(false);

  const { data: pendingOrders } = useGetOrderList(searchParams);
  const pendingOrdersData = useMemo(
    () =>
      (pendingOrders?.pages
        .map((page) => page.items)
        .flat()
        .filter(
          (order): order is IOrderListItem =>
            Boolean(order) && order.status === OrderStatus.Processing,
        ) ?? []),
    [pendingOrders],
  );
  const visiblePendingOrderIds = useMemo(
    () =>
      (pendingOrdersData ?? [])
        .map((order) => Number(order?.order_id))
        .filter((id) => Number.isFinite(id)),
    [pendingOrdersData],
  );
  const selectedPendingOrders = useMemo(
    () =>
      (pendingOrdersData ?? []).filter((order) =>
        selectedPendingOrderIds.has(Number(order?.order_id)),
      ),
    [pendingOrdersData, selectedPendingOrderIds],
  );
  const allVisibleSelected =
    visiblePendingOrderIds.length > 0 &&
    visiblePendingOrderIds.every((id) => selectedPendingOrderIds.has(id));
  const activePendingOrder = useMemo(
    () =>
      pendingOrdersData.find(
        (order) => Number(order?.order_id) === Number(selectedOrderId),
      ) ?? null,
    [pendingOrdersData, selectedOrderId],
  );

  const prevBranchId = useRef<number | null>(selectedBranchId ?? null);

  useEffect(() => {
    setSearchParams((prev) => ({
      ...prev,
      branch_id: selectedBranchId ?? undefined,
      page_index: 1,
    }));
  }, [selectedBranchId]);

  useEffect(() => {
    const nextBranchId = selectedBranchId ?? null;
    if (prevBranchId.current === nextBranchId) return;
    prevBranchId.current = nextBranchId;
    setIsOpen(false);
    if (state.order.id || state.customer.id || state.items.length) {
      reset();
    }
  }, [reset, selectedBranchId, state.customer.id, state.items.length, state.order.id]);

  useEffect(() => {
    if (isOpen || isCancelModalOpen) return;
    setSelectedPendingOrderIds(new Set());
  }, [isCancelModalOpen, isOpen]);

  useEffect(() => {
    setSelectedPendingOrderIds((prev) => {
      if (prev.size === 0) return prev;
      const visibleIdSet = new Set(visiblePendingOrderIds);
      const next = new Set(
        Array.from(prev).filter((id) => visibleIdSet.has(id)),
      );
      return next.size === prev.size ? prev : next;
    });
  }, [visiblePendingOrderIds]);

  const handleOrderSelect = (order: IOrderListItem) => {
    if (order.status !== OrderStatus.Processing) {
      toast.error("Đơn này không còn ở trạng thái đang chờ thanh toán.");
      void queryClient.invalidateQueries({ queryKey: ["list-orders"] });
      setIsOpen(false);
      return;
    }
    onOrderSelect(order);
    setIsOpen(false);
  };

  const toggleOrderSelection = (orderId: number, checked: boolean) => {
    setSelectedPendingOrderIds((prev) => {
      const next = new Set(prev);
      if (checked) {
        next.add(orderId);
      } else {
        next.delete(orderId);
      }
      return next;
    });
  };

  const handleToggleSelectAll = () => {
    setSelectedPendingOrderIds((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        visiblePendingOrderIds.forEach((id) => next.delete(id));
      } else {
        visiblePendingOrderIds.forEach((id) => next.add(id));
      }
      return next;
    });
  };

  const handleBulkCancel = async () => {
    const orderIds = selectedPendingOrders
      .map((order) => Number(order?.order_id))
      .filter((id) => Number.isFinite(id));

    if (!orderIds.length) {
      toast.error("Vui lòng chọn đơn hàng cần hủy.");
      return false;
    }

    setIsBulkCancelling(true);
    try {
      const failedOrderIds: number[] = [];
      for (const orderId of orderIds) {
        try {
          await cancelOrderRequest(orderId);
        } catch {
          failedOrderIds.push(orderId);
        }
      }

      const successOrderIds = orderIds.filter(
        (orderId) => !failedOrderIds.includes(orderId),
      );

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["list-orders"] }),
        queryClient.invalidateQueries({ queryKey: ["list-orders-page"] }),
        queryClient.invalidateQueries({ queryKey: ["orderOverview"] }),
        ...successOrderIds.map((orderId) =>
          queryClient.invalidateQueries({
            queryKey: ["order-detail", orderId],
          }),
        ),
      ]);

      if (successOrderIds.length > 0) {
        toast.success(
          `Đã hủy ${successOrderIds.length}/${orderIds.length} đơn hàng đang chờ.`,
        );
      }

      if (failedOrderIds.length > 0) {
        toast.error(
          `Có ${failedOrderIds.length} đơn hàng hủy không thành công. Vui lòng thử lại.`,
        );
        return false;
      }

      setSelectedPendingOrderIds(new Set());
      setIsCancelModalOpen(false);
      setIsOpen(false);
      if (successOrderIds.length > 0) {
        if (typeof window !== "undefined") {
          window.setTimeout(() => onOrdersCancelled?.(successOrderIds), 0);
        } else {
          onOrdersCancelled?.(successOrderIds);
        }
      }
      return true;
    } finally {
      setIsBulkCancelling(false);
    }
  };

  // useEffect(() => {
  //   const handleScroll = () => {
  //     if (!hasNextPage || isFetching) return;
  //     fetchNextPage();
  //   };
  //   const observer = new IntersectionObserver((entries) => {
  //     if (entries[0].isIntersecting) {
  //       handleScroll();
  //     }
  //   });
  //   observer.observe(document.querySelector(".scrollbar-thin")!);
  //   return () => {
  //     observer.disconnect();
  //   };
  // }, [hasNextPage, isFetching]);

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className="bg-gradient-to-r from-[#4a90e2] to-[#3f7bc0] hover:bg-blue-700 text-white text-sm px-2 h-7 lg:h-8 shadow-sm"
        >
          <span className="flex items-center gap-2">
            {state.order.id ? (
              activePendingOrder ? (
                <>
                  <span className="font-medium">{activePendingOrder.code}</span>
                  <span className="text-sm opacity-90">
                    - {activePendingOrder.full_name}
                  </span>
                </>
              ) : (
                `Chọn đơn hàng chờ (${pendingOrdersData.length})`
              )
            ) : (
              `Chọn đơn hàng chờ (${pendingOrdersData.length})`
            )}
          </span>
          <ChevronDown className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent className="w-[400px] p-0" align="start">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#4a90e2] to-[#3f7bc0] text-white p-3">
          <h3 className="font-medium text-sm">
            CÁC ĐƠN HÀNG CHỜ ĐANG THANH TOÁN
          </h3>
        </div>

        {/* Search */}
        <div className="p-3 border-b border-gray-100">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="Tìm kiếm theo mã hóa đơn"
              value={searchParams.text_search}
              onChange={(e) =>
                setSearchParams({
                  ...searchParams,
                  text_search: e.target.value,
                })
              }
              className="pl-10 text-sm"
            />
          </div>
          <div className="mt-2 flex items-center justify-between gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 text-xs"
              onClick={handleToggleSelectAll}
              disabled={!visiblePendingOrderIds.length}
            >
              {allVisibleSelected ? "Bỏ chọn tất cả" : "Chọn tất cả đơn hàng"}
            </Button>
            <Button
              type="button"
              size="sm"
              className="h-8 bg-red-500 text-xs text-white hover:bg-red-600"
              onClick={() => {
                setIsOpen(false);
                setIsCancelModalOpen(true);
              }}
              disabled={selectedPendingOrderIds.size === 0}
            >
              <Trash2 className="mr-1 h-3.5 w-3.5" />
              Hủy đã chọn
              {selectedPendingOrderIds.size > 0 ? ` (${selectedPendingOrderIds.size})` : ""}
            </Button>
          </div>
        </div>

        {/* Order List */}
        <div className="max-h-[300px] overflow-y-auto scrollbar-thin">
          {pendingOrdersData && pendingOrdersData.length > 0 ? (
            <div className="p-2">
              {pendingOrdersData.map((order) => (
                <div
                  key={order?.order_id}
                  className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors hover:bg-gray-50 ${
                    Number(selectedOrderId) === order?.order_id
                      ? "bg-blue-50 border border-blue-200"
                      : ""
                  }`}
                  onClick={() => handleOrderSelect(order)}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="flex items-center"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <Checkbox
                        checked={selectedPendingOrderIds.has(Number(order?.order_id))}
                        onCheckedChange={(checked) =>
                          toggleOrderSelection(
                            Number(order?.order_id),
                            Boolean(checked),
                          )
                        }
                        aria-label={`Chọn đơn hàng ${order?.code}`}
                      />
                    </div>
                    {Number(selectedOrderId) === order?.order_id && (
                      <Check className="h-4 w-4 text-blue-600" />
                    )}
                    <div>
                      <div className="font-medium text-sm text-blue-600">
                        {order?.code}
                      </div>
                      <div className="text-sm text-gray-900">
                        {order?.full_name}
                      </div>

                      <div className="text-xs text-gray-500">
                        Tạo lúc: {getDateTime(order?.created_date)}
                      </div>
                      <div className="text-xs text-gray-500">
                        Tạo bởi: {order?.created_by_name || order?.created_by || "-"}
                      </div>
                      <div className="text-xs text-gray-500">
                        Cập nhật lúc: {getDateTime(order?.updated_date)}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-green-600">
                      {OrderStatusLabel[order?.status]}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-6 text-center text-gray-500">
              <div className="text-sm">Không có đơn hàng nào</div>
              <div className="text-xs mt-1">Thử tìm kiếm với từ khóa khác</div>
            </div>
          )}
        </div>
      </DropdownMenuContent>

      <CancelOrderModal
        isOpen={isCancelModalOpen}
        onClose={() => {
          if (isBulkCancelling) return;
          setIsCancelModalOpen(false);
        }}
        orderNumber={
          selectedPendingOrders.length === 1
            ? selectedPendingOrders[0]?.code
            : `${selectedPendingOrders.length} đơn hàng đang chờ`
        }
        onConfirm={async () => {
          const result = await handleBulkCancel();
          if (result !== false) {
            setIsCancelModalOpen(false);
          }
          return result;
        }}
      />
    </DropdownMenu>
  );
}
