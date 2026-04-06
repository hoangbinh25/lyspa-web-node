"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  HelpCircle,
  Search,
  Filter,
  Upload,
  Download,
  Settings,
} from "lucide-react";

interface WarehouseHelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function WarehouseHelpModal({
  isOpen,
  onClose,
}: WarehouseHelpModalProps) {
  const helpItems = [
    {
      icon: Search,
      title: "Tìm kiếm",
      description:
        "Nhập mã phiếu chuyển để tìm kiếm nhanh các bản ghi trong kho",
    },
    {
      icon: Filter,
      title: "Bộ lọc",
      description:
        "Sử dụng bộ lọc bên trái để lọc theo chi nhánh, ngày xuất và các tiêu chí khác",
    },
    {
      icon: Upload,
      title: "Import file",
      description: "Nhập dữ liệu từ file Excel. Hỗ trợ định dạng .xlsx và .xls",
    },
    {
      icon: Download,
      title: "Xuất file",
      description:
        "Xuất dữ liệu ra file Excel hoặc tải template mẫu để nhập liệu",
    },
    {
      icon: Settings,
      title: "Cài đặt",
      description:
        "Tùy chỉnh các thiết lập hiển thị và thông báo theo nhu cầu của bạn",
    },
  ];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-blue-600" />
            Hướng dẫn sử dụng
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {helpItems.map((item, index) => {
            const IconComponent = item.icon;
            return (
              <div key={index} className="flex gap-4 p-4 bg-gray-50 rounded-lg">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <IconComponent className="w-5 h-5 text-blue-600" />
                  </div>
                </div>
                <div>
                  <h4 className="font-medium text-gray-900 mb-1">
                    {item.title}
                  </h4>
                  <p className="text-sm text-gray-600">{item.description}</p>
                </div>
              </div>
            );
          })}

          <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <h4 className="font-medium text-blue-900 mb-2">💡 Mẹo sử dụng</h4>
            <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
              <li>Sử dụng Ctrl+F để tìm kiếm nhanh trên trang</li>
              <li>Click vào tiêu đề cột để sắp xếp dữ liệu</li>
              <li>Chọn nhiều dòng để xuất dữ liệu theo lựa chọn</li>
              <li>Sử dụng bộ lọc ngày để xem dữ liệu theo khoảng thời gian</li>
            </ul>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
