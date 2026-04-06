"use client";

import { Button } from "@/components/ui/button";
import { DateInputPicker } from "@/components/ui/date-input-picker";
import type { Branch } from "@/lib/api/customers";
import type { IVoucherType } from "@/lib/api/voucher";
import { VoucherStatus } from "@/lib/types/voucher";
import { X, Filter } from "lucide-react";
import { useEffect, useRef } from "react";
import { format } from "date-fns";

interface FilterSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  branch: string;
  setBranch: (value: string) => void;
  issueDate: string;
  setIssueDate: (value: string) => void;
  expiryDate: string;
  setExpiryDate: (value: string) => void;
  cardType: string;
  setCardType: (value: string) => void;
  status: string;
  setStatus: (value: string) => void;
  branches?: Branch[];
  voucherType?: { items?: IVoucherType[] };
  onSearch: () => void;
  onReset: () => void;
}

export function FilterSidebar({
  isOpen,
  onClose,
  branch,
  setBranch,
  issueDate,
  setIssueDate,
  expiryDate,
  setExpiryDate,
  cardType,
  setCardType,
  status,
  setStatus,
  branches,
  voucherType,
  onSearch,
  onReset,
}: FilterSidebarProps) {
  const sidebarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        sidebarRef.current &&
        !sidebarRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, onClose]);

  const handleReset = () => {
    setBranch("all");
    setIssueDate("");
    setExpiryDate("");
    setCardType("all");
    setStatus("all");
    onReset();
  };

  const handleApplyFilters = () => {
    onSearch();
    onClose();
  };

  return (
    <>
      {/* Backdrop */}
      {isOpen && <div className="fixed inset-0 bg-black/50 z-40" />}

      {/* Sidebar */}
      <div
        ref={sidebarRef}
        className={`fixed top-0 right-0 h-full w-80 bg-white shadow-2xl transform transition-transform duration-300 ease-in-out z-50 ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gradient-to-r from-[#4a90e2] to-[#3f7bc0]">
            <div className="flex items-center space-x-2">
              <Filter className="w-5 h-5 text-white" />
              <h2 className="text-lg font-semibold text-white">Bộ lọc</h2>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="text-white hover:bg-white/20 p-1"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>

          {/* Filter Content */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 w-full">

            {/* Ngày cấp */}
            <div className="w-full">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Ngày cấp
              </label>
              <DateInputPicker
                value={issueDate ? new Date(issueDate) : null}
                placeholder="Chọn ngày"
                onChange={(date) => setIssueDate(date ? format(date, "dd-MM-yyyy") : "")}
                inputClassName="!w-full h-10 bg-white border-gray-300 focus:border-[#4a90e2] focus:ring-[#4a90e2] justify-between focus:text-white"
              />
            </div>

            {/* Ngày hết hạn */}
            <div className="w-full">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Ngày hết hạn
              </label>
              <DateInputPicker
                value={expiryDate ? new Date(expiryDate) : null}
                placeholder="Chọn ngày"
                onChange={(date) => setExpiryDate(date ? format(date, "dd-MM-yyyy") : "")}
                inputClassName="!w-full h-10 bg-white border-gray-300 focus:border-[#4a90e2] focus:ring-[#4a90e2] justify-between focus:text-white"
              />
            </div>

            {/* Loại thẻ */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Loại thẻ
              </label>
              <select
                value={cardType}
                onChange={(e) => setCardType(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-sm focus:border-[#4a90e2] focus:ring-1 focus:ring-[#4a90e2]"
              >
                <option value="all">Tất cả</option>
                {voucherType?.items?.map((item: IVoucherType) => (
                  <option key={item.value} value={item.value}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Tình trạng */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tình trạng
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-sm focus:border-[#4a90e2] focus:ring-1 focus:ring-[#4a90e2]"
              >
                <option value="all">Tất cả</option>
                <option value={VoucherStatus.Active}>Sử dụng</option>
                <option value={VoucherStatus.Completed}>Hoàn thành</option>
                <option value={VoucherStatus.Recall}>Thu hồi</option>
                <option value={VoucherStatus.Remove}>Xóa</option>
              </select>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="p-4 border-t border-gray-200 bg-gray-50">
            <div className="flex space-x-3">
              <Button
                variant="outline"
                onClick={handleReset}
                className="flex-1 border-gray-300 text-gray-700 hover:bg-gray-100 bg-transparent"
              >
                Đặt lại
              </Button>
              <Button
                onClick={handleApplyFilters}
                className="flex-1 bg-gradient-to-r from-[#4a90e2] to-[#3f7bc0] text-white hover:from-[#3f7bc0] hover:to-[#2563eb]"
              >
                Áp dụng
              </Button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
