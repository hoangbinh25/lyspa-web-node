"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { X } from "lucide-react";
import { NumberInput } from "../ui/number-input";

interface OrderDiscountModalProps {
  isOpen: boolean;
  onClose: () => void;
  totalAmount: number;
  currentDiscountAmount?: number;
  currentDiscountPercent?: number;
  onApplyDiscount: (
    discountPercent: number,
    discountAmount: number,
    usePoints: boolean,
    source: "percent" | "amount"
  ) => void;
}

export default function OrderDiscountModal({
  isOpen,
  onClose,
  totalAmount,
  currentDiscountAmount = 0,
  currentDiscountPercent = 0,
  onApplyDiscount,
}: OrderDiscountModalProps) {
  const [selectedPercent, setSelectedPercent] = useState(0);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [lastEdited, setLastEdited] = useState<"percent" | "amount">("percent");
  const [usePoints, setUsePoints] = useState(false);

  const discountOptions = [0, 5, 10, 15, 20, 25, 30];

  const handlePercentSelect = (percent: number) => {
    const clampedPercent = Math.max(0, Math.min(100, percent));
    setLastEdited("percent");
    setSelectedPercent(clampedPercent);
    const amount = Math.round((totalAmount * clampedPercent) / 100);
    setDiscountAmount(Math.min(amount, totalAmount));
  };

  const handleAmountChange = (amount: number) => {
    const clampedAmount = Math.max(0, Math.min(amount, totalAmount));
    setLastEdited("amount");
    setDiscountAmount(clampedAmount);
    const percent = totalAmount > 0 ? (clampedAmount / totalAmount) * 100 : 0;
    setSelectedPercent(Math.min(100, Number(percent.toFixed(2))));
  };

  useEffect(() => {
    if (!isOpen) return;

    const clampedAmount = Math.max(
      0,
      Math.min(currentDiscountAmount || 0, totalAmount),
    );
    const clampedPercent = Math.max(
      0,
      Math.min(currentDiscountPercent || 0, 100),
    );
    const resolvedPercent =
      clampedPercent > 0
        ? clampedPercent
        : totalAmount > 0
          ? Number(((clampedAmount / totalAmount) * 100).toFixed(2))
          : 0;

    setDiscountAmount(clampedAmount);
    setSelectedPercent(resolvedPercent);
    setLastEdited(clampedPercent > 0 ? "percent" : "amount");
    setUsePoints(false);
  }, [isOpen, totalAmount, currentDiscountAmount, currentDiscountPercent]);

  const handleSave = () => {
    onApplyDiscount(selectedPercent, discountAmount, usePoints, lastEdited);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent
        showCloseButton={false}
        className="max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col"
      >
        <DialogHeader className="bg-gradient-to-r from-blue-500 to-blue-600 text-white p-4 -m-6 mb-6 rounded-t-lg">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-lg font-semibold">
              Giảm giá cho đơn hàng
            </DialogTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="text-white hover:bg-white/20 h-8 w-8 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-6 pr-1">
          {/* Total Amount */}
          <div className="bg-gray-50 rounded-lg p-4 text-center">
            <div className="text-sm text-gray-600 mb-1">Tổng tiền</div>
            <div className="text-2xl font-bold text-blue-600">
              {totalAmount.toLocaleString("vi-VN")} đ
            </div>
          </div>

          {/* Discount Section */}
          <div>
            <Label className="text-base font-medium mb-3 block">Giảm giá</Label>

            {/* Percentage Buttons */}
            <div className="grid grid-cols-4 gap-2 mb-4">
              {discountOptions.map((percent) => (
                <Button
                  key={percent}
                  variant={selectedPercent === percent ? "default" : "outline"}
                  size="sm"
                  onClick={() => handlePercentSelect(percent)}
                  className={`h-10 text-sm font-medium ${
                    selectedPercent === percent
                      ? "bg-blue-500 text-white shadow-md"
                      : "border-gray-300 text-gray-700 hover:bg-blue-500 hover:text-white "
                  }`}
                >
                  {percent}%
                </Button>
              ))}
            </div>

            {/* Input Fields */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-sm text-gray-600">Phần trăm giảm</Label>
                <div className="relative">
                  <NumberInput
                    value={selectedPercent}
                    onChange={(value) => handlePercentSelect(value)}
                    step={0.1}
                    maxDecimal={2}
                    className="text-center h-10 pr-8 no-spinner"
                    placeholder="0"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">
                    %
                  </span>
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-sm text-gray-600">Số tiền giảm</Label>
                <div className="relative">
                  <NumberInput
                    value={discountAmount}
                    onChange={(value) => handleAmountChange(value)}
                    isMoney
                    className="text-center h-10 pr-8 no-spinner"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Use Points Checkbox */}
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
            <Label
              htmlFor="usePoints"
              className="flex items-center space-x-3 cursor-pointer"
            >
              <Checkbox
                id="usePoints"
                checked={usePoints}
                onCheckedChange={(checked) => setUsePoints(checked as boolean)}
                className="w-4 h-4 ring-1 ring-yellow-500"
              />
              <span className="text-sm font-medium">
                Áp dụng giảm giá sử dụng điểm
              </span>
            </Label>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t bg-white">
          <Button
            variant="outline"
            onClick={onClose}
            className="px-6 py-2 bg-red-500 text-white border-red-500 hover:bg-red-600"
          >
            Đóng
          </Button>
          <Button
            onClick={handleSave}
            className="px-6 py-2 bg-blue-500 hover:bg-blue-600"
          >
            Áp dụng
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
