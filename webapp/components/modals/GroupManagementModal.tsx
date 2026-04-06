"use client";

import { ApiCustomer, Customer } from "@/lib/api/customers";
import { GroupListItem, GroupSearchParams } from "@/lib/api/group";
import { queryClient } from "@/queries";
import {
  useDeleteGroup,
  useGroupsQuery,
  useUpdateGroup,
} from "@/queries/group";
import { Check, Edit, Plus, Trash2, Users, X } from "lucide-react";
import React, { useMemo } from "react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { useCustomerUpdate } from "@/queries/useCustomers";

interface GroupManagementModalProps {
  onClose: () => void;
  onCreateGroup: () => void;
  onEditGroup: (group: any) => void;
  onDeleteGroup: () => void;
  onAddCustomersToGroup: (group: GroupListItem) => void;
  onAddCustomerToGroup: () => void;
  showToast: (message: string) => void;
  isAddingToGroup: boolean;
  currentCustomer: ApiCustomer | null;
}

export const GroupManagementModal = ({
  onClose,
  onCreateGroup,
  onEditGroup,
  onDeleteGroup,
  onAddCustomersToGroup,
  onAddCustomerToGroup,
  showToast,
  isAddingToGroup,
  currentCustomer,
}: GroupManagementModalProps) => {
  const [search, setSearch] = React.useState("");
  const [searchParams, setSearchParams] = React.useState<GroupSearchParams>({
    page_index: 1,
    page_size: 20,
    text_search: "",
  });

  const { data: groups } = useGroupsQuery(searchParams);
  const mergedGroups: GroupListItem[] = useMemo(
    () => groups?.pages.flatMap((page) => page.items) || [],
    [groups]
  );

  const { mutate: deleteGroup } = useDeleteGroup();

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    console.log(e.target.value);
    setSearch(e.target.value);
    setSearchParams((prev) => ({
      ...prev,
      text_search: e.target.value,
    }));
  };

  const { mutate: updateCustomer } = useCustomerUpdate(
    Number(currentCustomer?.id)
  );

  const handleAddCustomerToGroup = (group: GroupListItem) => {
    // if (!currentCustomer) return;
    const groupIds =
      currentCustomer?.group_ids?.length > 0
        ? [...currentCustomer?.group_ids, group.id]
        : [group.id];

    console.log(groupIds, "ASDS>>>>");

    updateCustomer(
      {
        group_ids: groupIds,
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: ["groups", searchParams],
          });
          queryClient.invalidateQueries({
            queryKey: ["customer", Number(currentCustomer?.id)],
          });
          // onAddCustomerToGroup();
        },
        onError: (err) => {
          console.error(err);
          showToast(`Thêm khách hàng vào nhóm thất bại`);
        },
      }
    );
  };

  const handleRemoveCustomerFromGroup = (group: GroupListItem) => {
    if (!currentCustomer) return;
    const groupIds = currentCustomer.group_ids?.filter((id) => id !== group.id);

    updateCustomer(
      {
        group_ids: groupIds,
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: ["groups", searchParams],
          });
          queryClient.invalidateQueries({
            queryKey: ["customer", Number(currentCustomer?.id)],
          });
          // onAddCustomerToGroup();
          showToast(`Xóa khách hàng khỏi nhóm thành công`);
        },
        onError: () => {
          showToast(`Xóa khách hàng khỏi nhóm thất bại`);
        },
      }
    );
  };

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-2xl w-[900px] max-h-[700px] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-gray-100 bg-gradient-to-r from-blue-50 to-indigo-50">
          <h2 className="text-lg font-semibold text-[#323130] flex items-center">
            <Users className="w-5 h-5 mr-2 text-blue-600" />
            Quản lý nhóm
          </h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-8 w-8 p-0 hover:bg-blue-500 hover:text-white cursor-pointer rounded-full"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="p-4 border-b border-gray-100 bg-gray-50/50">
          <div className="flex items-center justify-between">
            <div className="flex-1 mr-4">
              <Input
                placeholder="Tìm kiếm nhóm khách hàng"
                className="h-10 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                onChange={(e) => handleSearchChange(e)}
                value={search}
              />
            </div>
            <Button
              className="bg-gradient-to-r from-blue-500 hover:from-blue-600 to-blue-700 text-white h-10 px-4 rounded-xl shadow-md transition-all duration-200 hover:shadow-lg"
              onClick={onCreateGroup}
            >
              Tạo mới
            </Button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="p-4">
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="grid grid-cols-3 gap-4 p-4 bg-gray-50 border-b border-gray-200 text-sm font-medium text-gray-700">
                <div>Tên nhóm</div>
                <div className="text-center">Số lượng khách</div>
                <div className="text-center">Thao tác</div>
              </div>

              <div className="divide-y divide-gray-100 overflow-y-auto">
                {mergedGroups.map((group) => (
                  <div
                    key={group.name}
                    className="grid grid-cols-3 gap-4 p-4 hover:bg-gray-50 transition-colors"
                  >
                    <div className="font-medium text-gray-900">
                      {group.name}
                    </div>
                    <div className="text-center">
                      <span className="bg-blue-100 text-blue-800 text-sm px-3 py-1 rounded-full font-medium">
                        {group.customers?.length > 0
                          ? group.customers?.length
                          : group.customer_ids?.length || 0}
                      </span>
                    </div>

                    {isAddingToGroup ? (
                      <div className="flex items-center justify-center space-x-2">
                        {currentCustomer &&
                          (!currentCustomer.group_ids?.includes(
                            Number(group.id)
                          ) ? (
                            <Button
                              size="sm"
                              className="bg-gradient-to-r from-blue-500 hover:from-blue-600 to-blue-700 text-white h-8 px-3 text-xs rounded-lg shadow-md transition-all duration-200 hover:shadow-lg"
                              onClick={() => handleAddCustomerToGroup(group)}
                            >
                              <Plus className="w-3 h-3 mr-1" />
                              Thêm vào nhóm
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              className="text-blue-600 ring-1 ring-blue-500 bg-white hover:bg-blue-600 hover:text-white cursor-pointer h-8 px-3 text-xs rounded-lg shadow-md transition-all duration-200 hover:shadow-lg"
                              onClick={() =>
                                handleRemoveCustomerFromGroup(group)
                              }
                            >
                              <Check className="w-3 h-3 mr-1" />
                              Đã thêm
                            </Button>
                          ))}
                      </div>
                    ) : (
                      <div className="flex items-center justify-center space-x-2">
                        <Button
                          size="sm"
                          className="bg-gradient-to-r from-blue-500 hover:from-blue-600 to-blue-700 text-white h-8 px-3 text-xs rounded-lg shadow-md transition-all duration-200 hover:shadow-lg"
                          onClick={() => onAddCustomersToGroup(group)}
                        >
                          <Plus className="w-3 h-3 mr-1" />
                          Thêm khách
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 w-8 p-0 border-gray-300 hover:bg-gray-50 rounded-lg bg-transparent"
                          onClick={() => onEditGroup(group)}
                        >
                          <Edit className="w-3 h-3 text-gray-600" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 w-8 p-0 border-red-300 hover:bg-red-50 rounded-lg bg-transparent"
                          onClick={() => {
                            deleteGroup(group.id, {
                              onSuccess: () => {
                                showToast(
                                  `Xóa nhóm khách hàng: ${group.name} thành công`
                                );
                                queryClient.invalidateQueries({
                                  queryKey: ["groups"],
                                });
                              },
                              onError: () => {
                                showToast(
                                  `Xóa nhóm khách hàng: ${group.name} thất bại`
                                );
                              },
                            });
                          }}
                        >
                          <Trash2 className="w-3 h-3 text-red-600" />
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-gray-100 bg-gray-50/50 flex justify-end">
          <Button
            className="bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 to-orange-700 text-white px-6 rounded-xl shadow-md transition-all duration-200 hover:shadow-lg"
            onClick={onClose}
          >
            <X className="w-4 h-4 mr-2" />
            Đóng
          </Button>
        </div>
      </div>
    </div>
  );
};
