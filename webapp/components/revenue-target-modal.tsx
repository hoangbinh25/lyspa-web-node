"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DateInputPicker } from "@/components/ui/date-input-picker";
import { NumberInput } from "@/components/ui/number-input";
import { useCreateRevenueTarget } from "@/queries/revenue-dashboard";
import { toast } from "sonner";
import { Target } from 'lucide-react';

interface RevenueTargetModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function RevenueTargetModal({ open, onOpenChange }: RevenueTargetModalProps) {
  const [deadline, setDeadline] = useState<Date | undefined>(undefined);
  const [targetAmount, setTargetAmount] = useState(0);
  const [note, setNote] = useState("");

  const createMutation = useCreateRevenueTarget();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!deadline) {
      toast.error("Vui lòng chọn thời hạn");
      return;
    }

    if (!targetAmount || targetAmount <= 0) {
      toast.error("Vui lòng nhập mục tiêu doanh thu hợp lệ");
      return;
    }

    try {
      await createMutation.mutateAsync({
        deadline: deadline.toISOString(),
        targetAmount,
        note: note || "",
      });

      toast.success("Thiết lập mục tiêu thành công");
      onOpenChange(false);
      
      // Reset form
      setDeadline(undefined);
      setTargetAmount(0);
      setNote("");
    } catch (error) {
      toast.error("Có lỗi xảy ra khi thiết lập mục tiêu");
      console.error(error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-lg">
              <Target className="w-5 h-5 text-white" />
            </div>
            <DialogTitle className="text-xl">Thiết lập mục tiêu doanh thu</DialogTitle>
          </div>
          <DialogDescription>
            Đặt mục tiêu doanh thu mới cho doanh nghiệp của bạn
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="deadline">
              Thời hạn <span className="text-red-500">*</span>
            </Label>
            <DateInputPicker
              value={deadline}
              onChange={setDeadline}
              placeholder="Chọn thời hạn"
              className="w-full"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="target_amount">
              Mục tiêu doanh thu (VND) <span className="text-red-500">*</span>
            </Label>
            <NumberInput value={targetAmount} onChange={setTargetAmount} isMoney />
            {targetAmount > 0 && (
              <p className="text-xs text-gray-500">
                {new Intl.NumberFormat("vi-VN").format(Number(targetAmount))} đồng
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="note">Ghi chú</Label>
            <Textarea
              id="note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Nhập ghi chú cho mục tiêu này..."
              rows={3}
              className="resize-none"
            />
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={createMutation.isPending}
            >
              Hủy
            </Button>
            <Button
              type="submit"
              className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700"
              disabled={createMutation.isPending}
            >
              {createMutation.isPending ? "Đang lưu..." : "Lưu mục tiêu"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
