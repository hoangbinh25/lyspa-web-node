"use client";

import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { IPromotionCondition, IUsableCoupon } from "@/lib/api/promotion";
import { formatCurrencyVND } from "@/lib/utils/currency";

export type CouponEligibilityEntry = {
  coupon: IUsableCoupon;
  isEligible: boolean;
  neededAmount: number;
  discountType?: number;
  discountValue?: number;
  minRequired: number;
  sortedConditions: IPromotionCondition[];
  appliedCondition: IPromotionCondition | null;
  appliedDiscountAmount: number;
};

interface CouponSelectionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  couponBaseAmount: number;
  eligibleCoupons: CouponEligibilityEntry[];
  ineligibleCoupons: CouponEligibilityEntry[];
  onSelect: (entry: CouponEligibilityEntry) => void;
  applyDisabled?: boolean;
}

const formatDiscount = (discountType?: number, discountValue?: number) => {
  if (typeof discountValue !== "number") return "Chưa rõ mức giảm";
  if (discountType === 1) return `${discountValue}%`;
  return formatCurrencyVND(discountValue);
};

export function CouponSelectionModal({
  open,
  onOpenChange,
  couponBaseAmount,
  eligibleCoupons,
  ineligibleCoupons,
  onSelect,
  applyDisabled = false,
}: CouponSelectionModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[800px]">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold">
            Danh sách coupon khả dụng
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="text-xs text-gray-600">
            Tổng trước coupon: {formatCurrencyVND(couponBaseAmount)}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-emerald-800">
                  Đủ điều kiện
                </span>
                <span className="text-[11px] text-emerald-700">
                  {eligibleCoupons.length}
                </span>
              </div>
              {eligibleCoupons.length === 0 ? (
                <p className="text-xs text-emerald-700 mt-2">
                  Chưa có coupon phù hợp
                </p>
              ) : (
                <div className="mt-2 space-y-2.5">
                  {eligibleCoupons.map((entry) => (
                    <button
                      key={entry.coupon.id || entry.coupon.code}
                      type="button"
                      onClick={() => onSelect(entry)}
                      className="w-full text-left rounded-md border border-emerald-200 bg-white px-3 py-2.5 text-[12px] text-emerald-800 hover:bg-emerald-100 transition-colors"
                      disabled={applyDisabled}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-semibold">
                          {entry.coupon.code}
                        </span>
                        <span className="text-sm text-emerald-700">
                          {formatDiscount(entry.discountType, entry.discountValue)}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[11px] text-emerald-700">
                        <span>
                          {entry.appliedCondition?.from_price
                            ? `Bậc hiện tại: ${formatCurrencyVND(
                                entry.appliedCondition.from_price,
                              )}`
                            : entry.minRequired > 0
                              ? `Đạt từ ${formatCurrencyVND(entry.minRequired)}`
                              : "Không yêu cầu tối thiểu"}
                        </span>
                        {typeof entry.coupon.quantity === "number" && (
                          <span>Còn {entry.coupon.quantity}</span>
                        )}
                      </div>
                      {entry.sortedConditions.length > 1 && (
                        <div className="mt-1.5 text-[11px] text-emerald-700">
                          {(() => {
                            const upcomingTiers = entry.sortedConditions.filter(
                              (condition) =>
                                condition.from_price >
                                (entry.appliedCondition?.from_price ?? 0),
                            );
                            if (!upcomingTiers.length) {
                              return "Đã ở bậc khuyến mãi cao nhất.";
                            }
                            return (
                              <div className="space-y-0.5">
                                {upcomingTiers.slice(0, 2).map((tier, idx) => {
                                  const neededAmount = Math.max(
                                    tier.from_price - couponBaseAmount,
                                    0,
                                  );
                                  return (
                                    <div key={`${entry.coupon.code}-tier-${idx}`}>
                                      {neededAmount > 0
                                        ? `Cần thêm ${formatCurrencyVND(
                                            neededAmount,
                                          )} để đạt ${formatCurrencyVND(
                                            tier.from_price,
                                          )}`
                                        : `Đã đạt mốc ${formatCurrencyVND(
                                            tier.from_price,
                                          )}`}
                                    </div>
                                  );
                                })}
                                {upcomingTiers.length > 2 && (
                                  <div>+ {upcomingTiers.length - 2} mốc khác</div>
                                )}
                              </div>
                            );
                          })()}
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-amber-800">
                  Chưa đủ điều kiện
                </span>
                <span className="text-[11px] text-amber-700">
                  {ineligibleCoupons.length}
                </span>
              </div>
              {ineligibleCoupons.length === 0 ? (
                <p className="text-xs text-amber-700 mt-2">
                  Không có coupon cần thêm điều kiện
                </p>
              ) : (
                <div className="mt-2 space-y-2.5">
                  {ineligibleCoupons.map((entry) => (
                    <div
                      key={entry.coupon.id || entry.coupon.code}
                      className="rounded-md border border-amber-200 bg-white px-3 py-2.5 text-[12px] text-amber-800"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-semibold">
                          {entry.coupon.code}
                        </span>
                        <span className="text-sm text-amber-700">
                          {formatDiscount(entry.discountType, entry.discountValue)}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[11px] text-amber-700">
                        <span>
                          Cần thêm {formatCurrencyVND(entry.neededAmount)} để
                          đạt {formatCurrencyVND(entry.minRequired)}
                        </span>
                        {typeof entry.coupon.quantity === "number" && (
                          <span>Còn {entry.coupon.quantity}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
