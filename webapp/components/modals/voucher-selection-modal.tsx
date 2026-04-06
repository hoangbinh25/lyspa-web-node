"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { X, Search } from "lucide-react";

interface Voucher {
  id: string;
  code: string;
  name: string;
  discount: string;
  validFrom: string;
  validTo: string;
  applicableFor: string;
}

interface VoucherSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyVoucher: (voucher: Voucher) => void;
}

export default function VoucherSelectionModal({
  isOpen,
  onClose,
  onApplyVoucher,
}: VoucherSelectionModalProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [voucherCode, setVoucherCode] = useState("");
  const [selectedVoucher, setSelectedVoucher] = useState<Voucher | null>(null);
  const [vouchers] = useState<Voucher[]>([
    // Sample data - replace with actual API call
  ]);

  const handleCheckCode = () => {
    // Implement voucher code validation logic
    console.log("Checking voucher code:", voucherCode);
  };

  const handleApply = () => {
    if (selectedVoucher) {
      onApplyVoucher(selectedVoucher);
      onClose();
    }
  };

  const filteredVouchers = vouchers.filter(
    (voucher) =>
      voucher.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      voucher.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent showCloseButton={false} className="!max-w-none w-[80vw] max-h-[90vh] !sm:max-w-none">
        <DialogHeader className="bg-gradient-to-r from-blue-500 to-blue-600 text-white p-4 -m-6 mb-4 rounded-t-lg">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-lg font-semibold">
              Áp dụng voucher (0)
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

        <div className="space-y-6 p-2">
          {/* Search and Code Input */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Tìm kiếm theo tên/ mã voucher"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 h-11"
              />
            </div>
            <div className="flex gap-3">
              <Input
                placeholder="Nhập mã voucher để kiểm tra"
                value={voucherCode}
                onChange={(e) => setVoucherCode(e.target.value)}
                className="flex-1 h-11"
              />
              <Button
                onClick={handleCheckCode}
                className="bg-blue-500 hover:bg-blue-600 px-8 h-11"
              >
                Kiểm tra mã
              </Button>
            </div>
          </div>

          <div className="border rounded-lg overflow-hidden bg-white shadow-sm">
            <div className="bg-gray-50 border-b">
              <div className="grid grid-cols-7 gap-6 p-4 text-sm font-semibold text-gray-700">
                <div className="min-w-[120px]">Mã voucher</div>
                <div className="min-w-[180px]">Tên voucher</div>
                <div className="min-w-[100px]">Giảm giá</div>
                <div className="min-w-[120px]">Ngày hiệu lực</div>
                <div className="min-w-[120px]">Ngày hết hạn</div>
                <div className="min-w-[140px]">Áp dụng cho</div>
                <div className="min-w-[80px] text-center">Chọn</div>
              </div>
            </div>

            <div className="min-h-[350px] max-h-[450px] overflow-y-auto">
              {filteredVouchers.length === 0 ? (
                <div className="flex items-center justify-center h-[350px] text-gray-500">
                  <div className="text-center">
                    <div className="text-lg mb-2">Không có voucher nào</div>
                    <div className="text-sm">Thử tìm kiếm với từ khóa khác</div>
                  </div>
                </div>
              ) : (
                filteredVouchers.map((voucher) => (
                  <div
                    key={voucher.id}
                    className={`grid grid-cols-7 gap-6 p-4 border-b hover:bg-gray-50 cursor-pointer transition-colors ${
                      selectedVoucher?.id === voucher.id
                        ? "bg-blue-50 border-blue-200"
                        : ""
                    }`}
                    onClick={() => setSelectedVoucher(voucher)}
                  >
                    <div className="text-sm font-medium text-blue-600">
                      {voucher.code}
                    </div>
                    <div className="text-sm">{voucher.name}</div>
                    <div className="text-sm font-semibold text-green-600">
                      {voucher.discount}
                    </div>
                    <div className="text-sm">{voucher.validFrom}</div>
                    <div className="text-sm">{voucher.validTo}</div>
                    <div className="text-sm">{voucher.applicableFor}</div>
                    <div className="flex justify-center">
                      <input
                        type="radio"
                        name="voucher"
                        checked={selectedVoucher?.id === voucher.id}
                        onChange={() => setSelectedVoucher(voucher)}
                        className="text-blue-500 w-4 h-4"
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-4 mt-8 pt-4 border-t">
          <Button
            variant="outline"
            onClick={onClose}
            className="px-8 py-2 bg-gray-500 text-white border-gray-500 hover:bg-gray-600"
          >
            Đóng
          </Button>
          <Button
            onClick={handleApply}
            disabled={!selectedVoucher}
            className="px-8 py-2 bg-blue-500 hover:bg-blue-600 disabled:opacity-50"
          >
            Áp dụng
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
