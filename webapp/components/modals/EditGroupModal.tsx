"use client";

import React from "react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Mail, Phone, Trash2, Users, X } from "lucide-react";
import { Edit } from "lucide-react";
import { ApiCustomer, Customer, Group } from "@/lib/api/customers";
import { useGetGroupById, useUpdateGroup } from "@/queries/group";
import { queryClient } from "@/queries";

interface EditGroupModalProps {
  onClose: () => void;
  group: Group;
  showToast: (message: string) => void;
}

export const EditGroupModal = ({
  onClose,
  group,
  showToast,
}: EditGroupModalProps) => {
  const [editGroupName, setEditGroupName] = React.useState(group.name);
  const [groupCustomers, setGroupCustomers] = React.useState(
    group.customer_ids || []
  );

  const { data: groupData } = useGetGroupById(group.id);
  const { mutate: updateGroup } = useUpdateGroup();

  const handleUpdateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    updateGroup(
      {
        id: group.id,
        body: {
          name: editGroupName,
          description: group.description,
          customer_ids: groupCustomers,
        },
      },
      {
        onSuccess: () => {
          onClose();
          queryClient.invalidateQueries({
            queryKey: ["groups"],
          });
          queryClient.invalidateQueries({
            queryKey: ["group", group.id],
          });
          showToast(`Cập nhật nhóm khách hàng: ${group.name} thành công!`);
        },
        onError: () => {
          showToast(`Cập nhật nhóm khách hàng: ${group.name} thất bại!`);
        },
      }
    );
  };

  const handleRemoveCustomer = (customerId: number) => {
    setGroupCustomers((prev) => prev.filter((id) => id !== customerId));
  };

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-2xl w-[600px] max-h-[90vh] overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-gray-100 bg-gradient-to-r from-blue-50 to-indigo-50">
          <h2 className="text-lg font-semibold text-[#323130] flex items-center">
            <Edit className="w-5 h-5 mr-2 text-blue-600" />
            Sửa tên nhóm: {group.name}
          </h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-8 w-8 p-0 hover:bg-gray-500 rounded-full"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        <form onSubmit={handleUpdateGroup} className="p-6">
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tên nhóm mới
            </label>
            <Input
              required
              value={editGroupName}
              onChange={(e) => setEditGroupName(e.target.value)}
              className="h-10 border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              placeholder="Nhập tên nhóm mới"
            />
          </div>
          <div className="mb-6">
            <div className="flex items-center mb-4">
              <Users className="w-5 h-5 mr-2 text-blue-600" />
              <h3 className="text-lg font-semibold text-gray-800">
                Danh sách khách hàng ({groupData?.customers?.length})
              </h3>
            </div>

            {groupData?.customers?.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Users className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>Chưa có khách hàng nào trong nhóm</p>
              </div>
            ) : (
              <div className="space-y-3 overflow-y-auto border rounded-lg p-3 bg-gray-50">
                {groupData?.customers?.map((customer: ApiCustomer) => {
                  return (
                    <div
                      key={customer.id}
                      className="flex items-center cursor-pointer justify-between p-3 bg-white rounded-lg border border-gray-200 hover:border-blue-300 transition-colors"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                          <span className="text-blue-600 font-semibold text-sm">
                            {customer.full_name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <h4 className="font-medium text-gray-900">
                            {customer.full_name}
                          </h4>
                          <div className="flex items-center space-x-4 text-sm text-gray-500">
                            <div className="flex items-center">
                              <Phone className="w-3 h-3 mr-1" />
                              {customer.phone_number}
                            </div>
                            <div className="flex items-center">
                              <Mail className="w-3 h-3 mr-1" />
                              {customer.email}
                            </div>
                          </div>
                        </div>
                      </div>
                      {/* <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveCustomer(customerId)}
                        className="text-red-500 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button> */}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex justify-end space-x-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="px-4 rounded-lg border-gray-300 hover:bg-gray-500"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              disabled={editGroupName === group.name}
              className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 to-blue-700 text-white px-6 rounded-lg shadow-md transition-all duration-200 hover:shadow-lg disabled:bg-gray-500 disabled:text-gray-50"
            >
              Cập nhật
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
