"use client";

import type { IServiceListItem } from "@/lib/api/service";
import { formatCurrencyVND } from "@/lib/utils/currency";
import { useGetServiceList } from "@/queries/service";
import React from "react";
import { Checkbox } from "../ui/checkbox";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Search, X, Package } from "lucide-react";

export const SelectServicesModal = ({
  onSelect,
  onClose,
  selectedServices,
}: {
  onSelect: (service: any) => void;
  onClose: () => void;
  selectedServices: any[];
}) => {
  const [searchTerm, setSearchTerm] = React.useState("");
  const [selected, setSelected] = React.useState<any[]>(selectedServices);

  const handleSelect = (service: any) => {
    setSelected((prev) => {
      if (prev.some((s) => s.id === service.id)) {
        return prev.filter((s) => s.id !== service.id);
      } else {
        return [
          ...prev,
          {
            id: service.id,
            name: service.name,
            quantity: service.unit_of_measure,
            unit_price: Number(service.sell_price),
            note: service.description,
          },
        ];
      }
    });
  };

  const { data } = useGetServiceList({
    text_search: searchTerm,
  });

  const services = data?.pages?.flatMap((page) => page.items) || [];

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-2xl w-[600px] max-h-[700px] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-gray-100 bg-gradient-to-r from-green-50 to-emerald-50">
          <h2 className="text-lg font-semibold text-[#323130] flex items-center">
            <Package className="w-5 h-5 mr-2 text-green-600" />
            Chọn dịch vụ
          </h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-8 w-8 p-0 hover:bg-white/50 rounded-full"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="p-3 border-b border-gray-100 bg-orange-50">
          <div className="text-center text-orange-700 text-sm font-medium">
            Bạn đang chọn {selected.length} dịch vụ
          </div>
          <div className="flex items-center justify-center mt-2">
            <label className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                className="rounded border-gray-300 text-green-600 focus:ring-green-500"
                checked={
                  selected.length === services.length && services.length > 0
                }
                onChange={(e) => {
                  if (e.target.checked) {
                    setSelected(
                      services.map((service) => ({
                        id: service.id,
                        name: service.name,
                        quantity: service.unit_of_measure,
                        unit_price: Number(service.sell_price),
                        note: service.description,
                      }))
                    );
                  } else {
                    setSelected([]);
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
              placeholder="Tìm kiếm dịch vụ..."
              className="pl-10 h-10 border-gray-200 rounded-lg focus:ring-2 focus:ring-green-500/20 focus:border-green-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="p-4">
            <div className="space-y-2">
              {services.length > 0 ? (
                services.map((service: IServiceListItem) => {
                  const isSelected = selected.some((s) => s.id === service.id);

                  return (
                    <div
                      key={service.id}
                      onClick={() => handleSelect(service)}
                      className={`flex items-center gap-3 p-3 border border-gray-200 rounded-lg cursor-pointer transition-all hover:shadow-sm ${
                        isSelected
                          ? "bg-green-50 border-green-200 shadow-sm"
                          : "hover:bg-gray-50"
                      }`}
                    >
                      <Checkbox
                        checked={isSelected}
                        className="w-4 h-4 border-green-300 data-[state=checked]:bg-green-500 data-[state=checked]:border-green-500"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span
                            className={`font-medium ${
                              isSelected ? "text-green-700" : "text-gray-900"
                            }`}
                          >
                            {service.name}
                          </span>
                          <span className="text-sm font-semibold text-green-600">
                            {formatCurrencyVND(service.sell_price)}
                          </span>
                        </div>
                        {service.description && (
                          <p className="text-xs text-gray-500 mt-1 truncate">
                            {service.description}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-8">
                  <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">Không tìm thấy dịch vụ</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-gray-100 bg-gray-50/50 flex justify-between">
          <Button
            variant="outline"
            onClick={onClose}
            className="px-6 rounded-lg border-gray-300 hover:bg-gray-50 bg-transparent"
          >
            Hủy
          </Button>
          <Button
            onClick={() => {
              onSelect(selected);
            }}
            disabled={selected.length === 0}
            className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white px-6 rounded-lg shadow-md transition-all duration-200 hover:shadow-lg disabled:opacity-60"
          >
            Lưu ({selected.length})
          </Button>
        </div>
      </div>
    </div>
  );
};
