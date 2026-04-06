"use client";

import { Button } from "@/components/ui/button";
import {
  CustomerSearchParams,
  transformApiCustomer,
} from "@/lib/api/customers";
import { GroupListItem } from "@/lib/api/group";
import { useGetGroupById, useUpdateGroup } from "@/queries/group";
import { useCustomers } from "@/queries/useCustomers";
import { format } from "date-fns";
import { Search, Users, X } from "lucide-react";
import React, { useEffect } from "react";
import { Avatar, AvatarFallback } from "../ui/avatar";
import { Input } from "../ui/input";
import { queryClient } from "@/queries";

interface CustomerSelectionModalProps {
  selectedGroupForCustomers: GroupListItem | null;
  setShowCustomerSelectModal: (show: boolean) => void;
  handleConfirmAddCustomersToGroup: () => void;
  showToast: (message: string) => void;
}

export const CustomerSelectionModal = ({
  selectedGroupForCustomers,
  setShowCustomerSelectModal,
  handleConfirmAddCustomersToGroup,
  showToast,
}: CustomerSelectionModalProps) => {
  const [search, setSearch] = React.useState("");
  const { data: group } = useGetGroupById(
    Number(selectedGroupForCustomers?.id)
  );

  const [selectedCustomers, setSelectedCustomers] = React.useState<number[]>(
    group?.customers || []
  );

  const [searchParams, setSearchParams] = React.useState<CustomerSearchParams>(
    {}
  );

  const {
    data: customers,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useCustomers(searchParams);

  const { mutate: updateGroup } = useUpdateGroup();

  const mergedCustomers = React.useMemo(() => {
    return (customers?.pages.flatMap((page) => page.data) || []).map(
      transformApiCustomer
    );
  }, [customers?.pages]);

  const onSelectCustomer = (customerId: number) => {
    if (selectedCustomers.includes(customerId)) {
      setSelectedCustomers(selectedCustomers.filter((id) => id !== customerId));
    } else {
      setSelectedCustomers([...selectedCustomers, customerId]);
    }
  };

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    const scrollBottom = scrollHeight - scrollTop;

    if (scrollBottom <= clientHeight && hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  };

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setSearchParams((prev) => ({
      ...prev,
      text_search: e.target.value || "",
      code: e.target.value || "",
      name: e.target.value || "",
      phone_number: e.target.value || "",
    }));
  };

  useEffect(() => {
    if (group?.customers) {
      setSelectedCustomers(group?.customers.map((c: any) => Number(c.id)));
    }
  }, [group]);

  const handleAddCustomersToGroup = () => {
    updateGroup(
      {
        id: Number(selectedGroupForCustomers?.id),
        body: {
          customer_ids: selectedCustomers,
          name: selectedGroupForCustomers?.name!,
          description: selectedGroupForCustomers?.description || "",
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: ["get-group-by-id", selectedGroupForCustomers?.id],
          });
          queryClient.invalidateQueries({
            queryKey: ["groups"],
          });
          handleConfirmAddCustomersToGroup();
          showToast("Thêm khách hàng vào nhóm thành công!");
        },
        onError: (err) => {
          console.error(err);
          showToast("Thêm khách hàng vào nhóm thất bại!");
        },
      }
    );
  };

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-2xl w-[900px] max-h-[700px] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between p-3 border-b border-gray-100 bg-gradient-to-r from-blue-50 to-indigo-50">
          <h2 className="text-base font-semibold text-[#323130] flex items-center">
            <Users className="w-4 h-4 mr-2 text-blue-600" />
            Chọn khách hàng cho nhóm "{selectedGroupForCustomers?.name}"
          </h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowCustomerSelectModal(false)}
            className="h-6 w-6 p-0 hover:bg-white/50 rounded-full"
          >
            <X className="w-3 h-3" />
          </Button>
        </div>

        <div className="p-3 border-b border-gray-100 bg-orange-50">
          <div className="text-center text-orange-700 text-sm font-medium">
            Bạn đang chọn {selectedCustomers?.length} khách hàng
          </div>
          <div className="flex items-center justify-center mt-2">
            <label className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                checked={selectedCustomers?.length === mergedCustomers.length}
                onChange={(e) => {
                  if (e.target.checked) {
                    setSelectedCustomers(
                      mergedCustomers.map((c) => Number(c?.id))
                    );
                  } else {
                    setSelectedCustomers([]);
                  }
                }}
              />
              <span className="text-sm text-gray-700">
                Chọn tất cả hiện tại
              </span>
            </label>
          </div>
        </div>

        <div className="p-3 border-b border-gray-100">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="Tìm kiếm khách hàng"
              className="pl-10 h-8 text-sm border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              value={search}
              onChange={(e) => handleSearch(e)}
            />
          </div>
        </div>

        <div className="flex-1 ">
          <div className="bg-white">
            <div className="grid grid-cols-5 gap-2 p-2 bg-gray-50 border-b border-gray-200 text-xs font-medium text-gray-700">
              <div>Tên khách hàng</div>
              <div>Số điện thoại</div>
              <div>Điểm</div>
              <div>Email</div>
              <div>Sinh nhật</div>
            </div>

            <div
              className="divide-y divide-gray-100 max-h-[400px] overflow-y-auto [scrollbar-width:thin] [scrollbar-color:rgb(156_163_175)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-gray-300/70 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-gray-400/70 dark:[&::-webkit-scrollbar-thumb]:bg-gray-600/70"
              onScroll={handleScroll}
            >
              {mergedCustomers.map((customer, index) => {
                const isSelected = selectedCustomers?.includes(
                  Number(customer?.id)
                );

                return (
                  <div
                    key={customer?.id}
                    className={`grid grid-cols-5 gap-2 p-2 hover:bg-gray-50 transition-colors cursor-pointer ${
                      isSelected ? "bg-blue-50 border-l-4 border-blue-500" : ""
                    }`}
                    onClick={() => onSelectCustomer(Number(customer?.id))}
                  >
                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        checked={isSelected}
                        onChange={() => onSelectCustomer(Number(customer?.id))}
                      />
                      <Avatar className="w-6 h-6">
                        <AvatarFallback
                          style={{ backgroundColor: customer.bgColor }}
                          className="text-white text-xs font-medium"
                        >
                          {customer?.initials}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="font-medium text-xs text-gray-900">
                          {customer?.id}
                        </div>
                        <div className="text-xs text-gray-500">
                          {customer.name}
                        </div>
                      </div>
                    </div>
                    <div className="text-xs text-gray-700 flex items-center">
                      {customer?.phone}
                    </div>
                    <div className="text-xs font-medium text-orange-600 flex items-center">
                      {customer?.points || 0}
                    </div>
                    <div className="text-xs text-gray-500 flex items-center">
                      {customer.email}
                    </div>
                    <div className="text-xs text-gray-500 flex items-center">
                      {customer?.birthday
                        ? format(customer?.birthday, "dd/MM/yyyy")
                        : "-"}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="p-3 border-t border-gray-100 bg-gray-50/50 flex justify-between">
          <Button
            variant="outline"
            onClick={() => setShowCustomerSelectModal(false)}
            className="px-4 rounded-lg border-gray-300 hover:bg-gray-50"
          >
            Hủy
          </Button>
          <Button
            className="bg-gradient-to-r from-green-500 hover:from-green-600 to-green-700 text-white px-4 rounded-lg shadow-md transition-all duration-200 hover:shadow-lg"
            onClick={handleAddCustomersToGroup}
            disabled={selectedCustomers?.length === 0}
          >
            Thêm vào nhóm ({selectedCustomers?.length})
          </Button>
        </div>
      </div>
    </div>
  );
};
