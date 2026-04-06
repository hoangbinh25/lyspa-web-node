"use client";

import { useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useGetOrderAdjustmentHistory } from "@/queries/order";
import {
  getOrderAdjustmentStatusClassName,
  getOrderAdjustmentStatusLabel,
} from "@/lib/utils/order-adjustment-history";
import { getDateTime } from "@/lib/utils/time";
import { ClipboardList, Clock, FilePenLine } from "lucide-react";

interface OrderAdjustmentHistorySheetProps {
  orderId?: number | null;
  orderCode?: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function OrderAdjustmentHistorySheet({
  orderId,
  orderCode,
  open,
  onOpenChange,
}: OrderAdjustmentHistorySheetProps) {
  const { data, error, isFetching, isLoading, refetch } =
    useGetOrderAdjustmentHistory(orderId ?? undefined, {
      enabled: open && Boolean(orderId),
    });

  useEffect(() => {
    if (!open || !orderId) return;
    void refetch();
  }, [open, orderId, refetch]);

  const adjustments = data?.items ?? [];
  const errorMessage =
    error instanceof Error
      ? error.message
      : "Không thể tải lịch sử chỉnh sửa lúc này.";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-4xl gap-0 overflow-hidden p-0 sm:max-w-4xl"
        centerWhenFits={false}
      >
        <DialogHeader className="border-b bg-white px-4 py-3">
          <DialogTitle className="flex items-center gap-2 text-base">
            <ClipboardList className="h-4 w-4 text-slate-600" />
            Lịch sử chỉnh sửa
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {orderCode ? `Đơn hàng ${orderCode}` : "Theo dõi toàn bộ lần điều chỉnh của đơn"}
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-hidden bg-slate-50">
          <ScrollArea className="h-[min(72vh,720px)]">
            <div className="space-y-2.5 p-3">
              {isLoading || (isFetching && adjustments.length === 0) ? (
                <div className="rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm text-slate-500">
                  Đang tải lịch sử chỉnh sửa...
                </div>
              ) : error ? (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-3 text-sm text-rose-700">
                  {errorMessage}
                </div>
              ) : adjustments.length === 0 ? (
                <div className="rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm text-slate-500">
                  Chưa có lịch sử điều chỉnh cho đơn hàng này.
                </div>
              ) : (
                adjustments.map((adjustment) => (
                  <div
                    key={adjustment.id}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge
                            variant="outline"
                            className={`h-5 px-2 text-[10px] font-medium ${getOrderAdjustmentStatusClassName(adjustment.status)}`}
                          >
                            {getOrderAdjustmentStatusLabel(adjustment.status)}
                          </Badge>
                          {adjustment.isForced ? (
                            <Badge variant="outline" className="h-5 px-2 text-[10px] text-amber-700">
                              Force
                            </Badge>
                          ) : null}
                        </div>
                        <div className="mt-1 line-clamp-2 text-sm font-medium leading-5 text-slate-900">
                          {adjustment.reason || "Không có lý do điều chỉnh"}
                        </div>
                      </div>

                      <div className="shrink-0 text-right text-[11px] text-slate-500">
                        {adjustment.createdDate ? getDateTime(adjustment.createdDate, "datetime") : "—"}
                      </div>
                    </div>

                    {adjustment.summaryItems?.length ? (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {adjustment.summaryItems.map((item, index) => (
                          <span
                            key={`${adjustment.id}-${index}`}
                            className="inline-flex rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] leading-4 text-slate-700"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    ) : adjustment.adjustmentType ? (
                      <div className="mt-2 text-[11px] text-slate-500">
                        Kiểu điều chỉnh: {adjustment.adjustmentType}
                      </div>
                    ) : null}

                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                      {adjustment.createdBy ? (
                        <span className="inline-flex items-center gap-1">
                          <FilePenLine className="h-3 w-3" />
                          {adjustment.createdBy}
                        </span>
                      ) : null}
                      {adjustment.approvedBy || adjustment.approvedAt ? (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {adjustment.approvedBy || "Đã xử lý"}
                          {adjustment.approvedAt
                            ? ` • ${getDateTime(adjustment.approvedAt, "datetime")}`
                            : ""}
                        </span>
                      ) : null}
                    </div>

                    {adjustment.approvalNote ? (
                      <div className="mt-1 text-[11px] text-slate-500">
                        Ghi chú duyệt: {adjustment.approvalNote}
                      </div>
                    ) : null}

                    {adjustment.warning ? (
                      <div className="mt-1 text-[11px] text-amber-700">
                        Cảnh báo: {adjustment.warning}
                      </div>
                    ) : null}
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </div>
      </DialogContent>
    </Dialog>
  );
}
