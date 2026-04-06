"use client";

import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";

import { useOrderForm } from "@/contexts/order-form-context";
import { formatCurrencyVND } from "@/lib/utils/currency";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { NumberInput } from "@/components/ui/number-input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { BadgePercent, PencilLine, ReceiptText, Wallet } from "lucide-react";

type DiscountMode = "amount" | "percent";

export interface OrderSummaryCardProps {
  className?: string;
  isEditable?: boolean;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

function SummaryRow({
  label,
  value,
  caption,
  valuePrefix,
  valueClassName,
  action,
}: {
  label: string;
  value: number;
  caption?: string;
  valuePrefix?: string;
  valueClassName?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-xl border border-gray-100 bg-gray-50/70 px-4 py-3">
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium text-gray-700">{label}</div>
        {caption ? <div className="mt-1 text-xs text-gray-500">{caption}</div> : null}
      </div>

      <div className="flex items-start gap-2">
        <div
          className={cn(
            "text-right text-sm font-semibold tabular-nums text-gray-900",
            valueClassName,
          )}
        >
          {valuePrefix ? <span>{valuePrefix}</span> : null}
          {formatCurrencyVND(value)}
        </div>
        {action}
      </div>
    </div>
  );
}

export function OrderSummaryCard({
  className,
  isEditable = true,
}: OrderSummaryCardProps) {
  const { state, orderPatch } = useOrderForm();

  const [isDiscountPopoverOpen, setIsDiscountPopoverOpen] = useState(false);
  const [discountMode, setDiscountMode] = useState<DiscountMode>("amount");
  const [discountAmount, setDiscountAmount] = useState(0);
  const [discountPercent, setDiscountPercent] = useState(0);

  const lineDiscountTotal = state.order.line_discount_total || 0;
  const subtotalAfterLineDiscount = Math.max(
    0,
    (state.order.subtotal || 0) - lineDiscountTotal,
  );
  const orderDiscountTotal = state.order.order_discount_total || 0;
  const orderDiscountRate = state.order.order_discount_rate || 0;
  const couponDiscountTotal = state.order.coupon_discount_total || 0;
  const taxTotal = state.order.tax_total || 0;
  const feeTotal = state.order.fee_total || 0;
  const taxAndFeeTotal = taxTotal + feeTotal;
  const moneyCardReduce = useMemo(
    () => state.voucher_infor.money.reduce((sum, entry) => sum + (entry.amount || 0), 0),
    [state.voucher_infor.money],
  );
  const payableTotal = Math.max(0, (state.order.grand_total || 0) - moneyCardReduce);

  useEffect(() => {
    if (!isDiscountPopoverOpen) return;

    const nextAmount = clamp(orderDiscountTotal, 0, subtotalAfterLineDiscount);
    const nextPercent =
      subtotalAfterLineDiscount > 0
        ? Number(((nextAmount / subtotalAfterLineDiscount) * 100).toFixed(2))
        : 0;

    setDiscountMode(orderDiscountRate > 0 ? "percent" : "amount");
    setDiscountAmount(nextAmount);
    setDiscountPercent(orderDiscountRate > 0 ? orderDiscountRate : nextPercent);
  }, [
    isDiscountPopoverOpen,
    orderDiscountRate,
    orderDiscountTotal,
    subtotalAfterLineDiscount,
  ]);

  const subtotalCaption =
    lineDiscountTotal > 0
      ? `Đã trừ giảm theo từng dòng ${formatCurrencyVND(lineDiscountTotal)}`
      : "Tổng sau giảm giá của từng sản phẩm/dịch vụ";

  const taxAndFeeCaption = [
    taxTotal > 0 ? `Thuế ${formatCurrencyVND(taxTotal)}` : null,
    feeTotal > 0 ? `Phụ phí ${formatCurrencyVND(feeTotal)}` : null,
  ]
    .filter(Boolean)
    .join(" • ");

  const discountCaption =
    discountMode === "percent"
      ? "Áp dụng theo phần trăm trên tổng tiền hàng"
      : "Áp dụng theo số tiền trực tiếp";

  const handleDiscountAmountChange = (value: number) => {
    const nextAmount = clamp(value, 0, subtotalAfterLineDiscount);
    const nextPercent =
      subtotalAfterLineDiscount > 0
        ? Number(((nextAmount / subtotalAfterLineDiscount) * 100).toFixed(2))
        : 0;

    setDiscountMode("amount");
    setDiscountAmount(nextAmount);
    setDiscountPercent(nextPercent);
  };

  const handleDiscountPercentChange = (value: number) => {
    const nextPercent = clamp(value, 0, 100);
    const nextAmount = Math.round((subtotalAfterLineDiscount * nextPercent) / 100);

    setDiscountMode("percent");
    setDiscountPercent(nextPercent);
    setDiscountAmount(clamp(nextAmount, 0, subtotalAfterLineDiscount));
  };

  const handleApplyDiscount = () => {
    if (discountMode === "percent") {
      orderPatch({
        order_discount_rate: clamp(discountPercent, 0, 100),
        order_discount_total: 0,
      });
    } else {
      orderPatch({
        order_discount_total: clamp(discountAmount, 0, subtotalAfterLineDiscount),
        order_discount_rate: 0,
      });
    }

    setIsDiscountPopoverOpen(false);
  };

  const handleClearDiscount = () => {
    setDiscountAmount(0);
    setDiscountPercent(0);
    setDiscountMode("amount");
    orderPatch({
      order_discount_total: 0,
      order_discount_rate: 0,
    });
    setIsDiscountPopoverOpen(false);
  };

  return (
    <Card className={cn("gap-0 border-gray-200 bg-white shadow-sm", className)}>
      <CardHeader className="border-b border-gray-100 px-5 py-4">
        <CardTitle className="flex items-center gap-2 text-base font-semibold text-gray-900">
          <ReceiptText className="h-4 w-4 text-sky-600" />
          Tổng kết đơn hàng
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4 px-5 py-5">
        <div className="space-y-3">
          <SummaryRow
            label="Tổng tiền hàng"
            value={subtotalAfterLineDiscount}
            caption={subtotalCaption}
          />

          <SummaryRow
            label="Giảm giá đơn hàng"
            value={orderDiscountTotal}
            valuePrefix={orderDiscountTotal > 0 ? "- " : undefined}
            valueClassName={orderDiscountTotal > 0 ? "text-rose-600" : "text-gray-900"}
            caption={
              orderDiscountRate > 0
                ? `${orderDiscountRate}% trên tổng tiền hàng`
                : "Nhập trực tiếp số tiền hoặc % giảm giá"
            }
            action={
              <Popover open={isDiscountPopoverOpen} onOpenChange={setIsDiscountPopoverOpen}>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={!isEditable}
                    className="h-8 w-8 rounded-full border border-gray-200 bg-white text-gray-500 hover:bg-gray-100 hover:text-gray-700"
                    aria-label="Chỉnh sửa giảm giá đơn hàng"
                  >
                    <PencilLine className="h-4 w-4" />
                  </Button>
                </PopoverTrigger>

                <PopoverContent
                  align="end"
                  sideOffset={8}
                  className="w-80 rounded-2xl border-gray-200 p-0 shadow-xl"
                >
                  <div className="border-b border-gray-100 px-4 py-3">
                    <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                      <BadgePercent className="h-4 w-4 text-sky-600" />
                      Thiết lập giảm giá đơn hàng
                    </div>
                    <p className="mt-1 text-xs text-gray-500">{discountCaption}</p>
                  </div>

                  <div className="space-y-4 px-4 py-4">
                    <div className="grid grid-cols-2 gap-2 rounded-xl bg-gray-100 p-1">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => setDiscountMode("amount")}
                        className={cn(
                          "h-9 rounded-lg text-sm shadow-none",
                          discountMode === "amount"
                            ? "bg-white text-gray-900"
                            : "bg-transparent text-gray-500 hover:bg-white/70",
                        )}
                      >
                        Theo tiền
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => setDiscountMode("percent")}
                        className={cn(
                          "h-9 rounded-lg text-sm shadow-none",
                          discountMode === "percent"
                            ? "bg-white text-gray-900"
                            : "bg-transparent text-gray-500 hover:bg-white/70",
                        )}
                      >
                        Theo %
                      </Button>
                    </div>

                    <div className="space-y-3">
                      <div className="space-y-1.5">
                        <div className="text-xs font-medium uppercase tracking-[0.08em] text-gray-400">
                          Số tiền giảm
                        </div>
                        <NumberInput
                          value={discountAmount}
                          onChange={handleDiscountAmountChange}
                          isMoney
                          disabled={!isEditable}
                          className={cn(
                            "h-10 border-gray-200 bg-white",
                            discountMode === "amount" && "border-sky-300 ring-1 ring-sky-100",
                          )}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="text-xs font-medium uppercase tracking-[0.08em] text-gray-400">
                          Phần trăm giảm
                        </div>
                        <div className="relative">
                          <NumberInput
                            value={discountPercent}
                            onChange={handleDiscountPercentChange}
                            maxDecimal={2}
                            disabled={!isEditable}
                            className={cn(
                              "h-10 border-gray-200 bg-white pr-10",
                              discountMode === "percent" &&
                                "border-sky-300 ring-1 ring-sky-100",
                            )}
                          />
                          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-400">
                            %
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl border border-gray-100 bg-gray-50 px-3 py-2 text-xs text-gray-500">
                      Mức giảm tối đa: {formatCurrencyVND(subtotalAfterLineDiscount)}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-gray-100 px-4 py-3">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleClearDiscount}
                      disabled={!isEditable}
                      className="text-gray-500 hover:bg-gray-100 hover:text-gray-700"
                    >
                      Xóa giảm giá
                    </Button>

                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setIsDiscountPopoverOpen(false)}
                        className="text-gray-500 hover:bg-gray-100 hover:text-gray-700"
                      >
                        Đóng
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={handleApplyDiscount}
                        disabled={!isEditable}
                        className="bg-sky-600 text-white hover:bg-sky-700"
                      >
                        Áp dụng
                      </Button>
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
            }
          />

          <SummaryRow
            label="Thuế/Phụ phí"
            value={taxAndFeeTotal}
            valuePrefix={taxAndFeeTotal > 0 ? "+ " : undefined}
            caption={taxAndFeeCaption || "Chưa phát sinh thuế hoặc phụ phí"}
            valueClassName={taxAndFeeTotal > 0 ? "text-sky-700" : "text-gray-900"}
          />
        </div>

        {couponDiscountTotal > 0 ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-700">
            Đã áp dụng coupon giảm {formatCurrencyVND(couponDiscountTotal)}.
          </div>
        ) : null}

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-4">
          <div className="text-xs font-semibold uppercase tracking-[0.12em] text-emerald-700">
            KHÁCH CẦN TRẢ
          </div>

          <div className="mt-2 flex items-end justify-between gap-3">
            <div className="text-2xl font-bold text-emerald-600 tabular-nums">
              {formatCurrencyVND(payableTotal)}
            </div>

            {moneyCardReduce > 0 ? (
              <div className="flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1 text-xs font-medium text-emerald-700">
                <Wallet className="h-3.5 w-3.5" />
                Đã trừ thẻ tiền {formatCurrencyVND(moneyCardReduce)}
              </div>
            ) : null}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
