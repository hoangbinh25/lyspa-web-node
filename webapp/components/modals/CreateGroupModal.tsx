"use client";

import React from "react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { X } from "lucide-react";
import { useCreateGroup } from "@/queries/group";
import { queryClient } from "@/queries";

interface CreateGroupModalProps {
  onClose: () => void;
  showToast: (message: string) => void;
}

export const CreateGroupModal = ({
  onClose,
  showToast,
}: CreateGroupModalProps) => {
  const [newGroupName, setNewGroupName] = React.useState("");
  const { mutate: createGroup } = useCreateGroup();

  const handleCreateGroup = () => {
    createGroup(
      { name: newGroupName, description: "", customer_ids: [] },
      {
        onSuccess: () => {
          showToast(`Tạo nhóm khách hàng: ${newGroupName} thành công!`);
          onClose();
          queryClient.invalidateQueries({
            queryKey: ["groups"],
          });
        },
        onError: (error) => {
          console.error("Error creating group", error);
          showToast(`Tạo nhóm khách hàng: ${newGroupName} thất bại!`);
        },
      }
    );
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-[500px]">
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold text-[#323130]">Quản lý nhóm</h2>
          <Button
            variant="default"
            size="sm"
            onClick={onClose}
            className="h-8 w-8 p-0 hover:bg-blue-500"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="p-6">
          <h3 className="text-sm font-medium text-[#888888] mb-4">
            TÊN NHÓM KHÁCH HÀNG MỚI
          </h3>
          <Input
            value={newGroupName}
            onChange={(e) => setNewGroupName(e.target.value)}
            placeholder="Nhập tên nhóm..."
            className="w-full"
          />
        </div>

        <div className="p-4 border-t flex justify-end space-x-2">
          <Button
            variant="destructive"
            className="bg-gradient-to-r from-orange-500 hover:from-orange-600 to-orange-700"
            onClick={onClose}
          >
            <X className="w-4 h-4 mr-2" />
            Đóng
          </Button>
          <Button
            className="bg-gradient-to-r from-blue-500 hover:from-blue-600 to-blue-700"
            onClick={handleCreateGroup}
          >
            Lưu thay đổi
          </Button>
        </div>
      </div>
    </div>
  );
};
