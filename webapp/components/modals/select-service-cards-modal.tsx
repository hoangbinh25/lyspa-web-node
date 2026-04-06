"use client";

import React from "react";
import { useGetServiceList } from "@/queries/service";
import { useGetListProduct } from "@/queries/product";
import { useGetVouchers } from "@/queries/voucher";
import type { IServiceListItem } from "@/lib/api/service";
import type { IProductListItem } from "@/lib/api/product";
import type { IVoucherItem } from "@/lib/api/voucher";
import {
  CardType,
  ComboItemType,
  getComboItemKey,
  getComboItemName,
  getComboItemTypeLabel,
  type IServiceCombo,
} from "@/lib/types/voucher";
import { formatCurrencyVND } from "@/lib/utils/currency";
import { Checkbox } from "../ui/checkbox";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Layers3, Package, Search, ShieldPlus, Sparkles, X } from "lucide-react";

const TAB_OPTIONS = [
  { value: ComboItemType.Service, label: "Dịch vụ", icon: Sparkles },
  { value: ComboItemType.Product, label: "Sản phẩm", icon: Package },
  { value: ComboItemType.Voucher, label: "Thẻ dịch vụ", icon: ShieldPlus },
] as const;

const mapServiceToComboItem = (service: IServiceListItem): IServiceCombo => ({
  id: service.id,
  item_type: ComboItemType.Service,
  item_type_name: "Dịch vụ",
  item_ref_id: service.id,
  item_name: service.name,
  service_name: service.name,
  quantity: 1,
  unit_price: Number(service.sell_price || 0),
  note: service.description || "",
});

const mapProductToComboItem = (product: IProductListItem): IServiceCombo => ({
  id: product.id,
  item_type: ComboItemType.Product,
  item_type_name: "Sản phẩm",
  item_ref_id: product.id,
  item_name: product.product_name,
  service_name: product.product_name,
  quantity: 1,
  unit_price: Number(product.sell_price || 0),
  note: product.description || "",
});

const mapVoucherToComboItem = (voucher: IVoucherItem): IServiceCombo => ({
  id: voucher.id,
  item_type: ComboItemType.Voucher,
  item_type_name: "Thẻ dịch vụ",
  item_ref_id: voucher.id,
  item_name: voucher.name,
  service_name: voucher.name,
  quantity: 1,
  unit_price: Number(voucher.price || 0),
  note: voucher.description || "",
});

export const SelectServiceCardsModal = ({
  onSelect,
  onClose,
  selectedCards,
}: {
  onSelect: (cards: IServiceCombo[]) => void;
  onClose: () => void;
  selectedCards: IServiceCombo[];
}) => {
  const [searchTerm, setSearchTerm] = React.useState("");
  const [selectedTab, setSelectedTab] = React.useState<ComboItemType>(
    ComboItemType.Service,
  );
  const [selected, setSelected] = React.useState<IServiceCombo[]>(selectedCards);

  const { data: serviceData } = useGetServiceList({
    text_search: searchTerm,
    page_size: 50,
  });
  const { data: productData } = useGetListProduct(
    {
      text_search: searchTerm,
      page_size: 50,
      is_active: true,
    },
    { enabled: selectedTab === ComboItemType.Product },
  );
  const { data: voucherData } = useGetVouchers({
    type: CardType.ByUsageCount,
    text_search: searchTerm,
    page_size: 50,
  });

  const services = React.useMemo(
    () =>
      (serviceData?.pages?.flatMap((page) => page.items) || []).map(
        mapServiceToComboItem,
      ),
    [serviceData?.pages],
  );
  const products = React.useMemo(
    () =>
      (productData?.pages?.flatMap((page) => page.items) || []).map(
        mapProductToComboItem,
      ),
    [productData?.pages],
  );
  const vouchers = React.useMemo(
    () =>
      (voucherData?.pages?.flatMap((page) => page.items) || []).map(
        mapVoucherToComboItem,
      ),
    [voucherData?.pages],
  );

  const currentItems = React.useMemo(() => {
    switch (selectedTab) {
      case ComboItemType.Product:
        return products;
      case ComboItemType.Voucher:
        return vouchers;
      default:
        return services;
    }
  }, [products, selectedTab, services, vouchers]);

  const currentTypeLabel = TAB_OPTIONS.find(
    (option) => option.value === selectedTab,
  )?.label;

  const selectedKeys = React.useMemo(
    () => new Set(selected.map((item) => getComboItemKey(item))),
    [selected],
  );

  const selectedCurrentCount = currentItems.filter((item) =>
    selectedKeys.has(getComboItemKey(item)),
  ).length;

  const handleSelect = (comboItem: IServiceCombo) => {
    const comboItemKey = getComboItemKey(comboItem);
    setSelected((prev) => {
      if (prev.some((item) => getComboItemKey(item) === comboItemKey)) {
        return prev.filter((item) => getComboItemKey(item) !== comboItemKey);
      }
      return [...prev, comboItem];
    });
  };

  const handleToggleAllCurrent = (checked: boolean) => {
    setSelected((prev) => {
      const selectedMap = new Map(
        prev.map((item) => [getComboItemKey(item), item] as const),
      );

      if (checked) {
        currentItems.forEach((item) => {
          selectedMap.set(getComboItemKey(item), item);
        });
      } else {
        currentItems.forEach((item) => {
          selectedMap.delete(getComboItemKey(item));
        });
      }

      return Array.from(selectedMap.values());
    });
  };

  const renderMeta = (item: IServiceCombo) => {
    switch (item.item_type) {
      case ComboItemType.Product:
        return `Loại: Sản phẩm • Giá bán ${formatCurrencyVND(item.unit_price || 0)}`;
      case ComboItemType.Voucher:
        return `Loại: Thẻ dịch vụ • Giá thẻ ${formatCurrencyVND(item.unit_price || 0)}`;
      default:
        return `Loại: Dịch vụ • Giá bán ${formatCurrencyVND(item.unit_price || 0)}`;
    }
  };

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-2xl w-[720px] max-h-[760px] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-gray-100 bg-gradient-to-r from-blue-50 to-indigo-50">
          <h2 className="text-lg font-semibold text-[#323130] flex items-center">
            <Layers3 className="w-5 h-5 mr-2 text-blue-600" />
            Chọn hạng mục cho combo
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

        <div className="p-3 border-b border-gray-100 bg-blue-50">
          <div className="text-center text-blue-700 text-sm font-medium">
            Combo có thể chứa dịch vụ, sản phẩm và thẻ dịch vụ.
          </div>
          <div className="text-center text-blue-700 text-sm font-medium mt-1">
            Bạn đang chọn {selected.length} hạng mục
          </div>
        </div>

        <div className="px-3 pt-3 border-b border-gray-100">
          <div className="flex gap-2 flex-wrap">
            {TAB_OPTIONS.map((option) => {
              const Icon = option.icon;
              const isActive = selectedTab === option.value;
              return (
                <Button
                  key={option.value}
                  type="button"
                  variant="outline"
                  onClick={() => setSelectedTab(option.value)}
                  className={
                    isActive
                      ? "border-blue-500 bg-blue-50 text-blue-700"
                      : "border-gray-200 text-gray-600"
                  }
                >
                  <Icon className="w-4 h-4 mr-1.5" />
                  {option.label}
                </Button>
              );
            })}
          </div>

          <div className="relative py-3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder={`Tìm kiếm ${currentTypeLabel?.toLowerCase() || "hạng mục"}...`}
              className="pl-10 h-10 border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>
        </div>

        <div className="px-4 py-3 border-b border-gray-100 bg-gray-50 flex items-center justify-between">
          <div className="text-sm text-gray-600">
            Đang xem: <span className="font-semibold text-gray-900">{currentTypeLabel}</span>
          </div>
          <label className="flex items-center space-x-2 cursor-pointer">
            <input
              type="checkbox"
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              checked={
                currentItems.length > 0 && selectedCurrentCount === currentItems.length
              }
              onChange={(event) => handleToggleAllCurrent(event.target.checked)}
            />
            <span className="text-sm text-gray-700">Chọn tất cả tab hiện tại</span>
          </label>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="p-4">
            <div className="space-y-2">
              {currentItems.length > 0 ? (
                currentItems.map((item) => {
                  const isSelected = selectedKeys.has(getComboItemKey(item));
                  return (
                    <div
                      key={getComboItemKey(item)}
                      onClick={() => handleSelect(item)}
                      className={`flex items-center gap-3 p-3 border border-gray-200 rounded-lg cursor-pointer transition-all hover:shadow-sm ${
                        isSelected
                          ? "bg-blue-50 border-blue-200 shadow-sm"
                          : "hover:bg-gray-50"
                      }`}
                    >
                      <Checkbox
                        checked={isSelected}
                        className="w-4 h-4 border-blue-300 data-[state=checked]:bg-blue-500 data-[state=checked]:border-blue-500"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-3">
                          <span
                            className={`font-medium truncate ${
                              isSelected ? "text-blue-700" : "text-gray-900"
                            }`}
                          >
                            {getComboItemName(item)}
                          </span>
                          <span className="text-sm font-semibold text-blue-600 whitespace-nowrap">
                            {formatCurrencyVND(item.unit_price || 0)}
                          </span>
                        </div>
                        <div className="mt-1 text-[11px] text-gray-500">
                          {renderMeta(item)}
                        </div>
                        <div className="mt-1 text-[10px] text-gray-400">
                          Nhóm: {getComboItemTypeLabel(item)}
                        </div>
                        {item.note && (
                          <p className="text-xs text-gray-500 mt-1 truncate">
                            {item.note}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-8">
                  <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">Không tìm thấy hạng mục phù hợp</p>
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
            className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white px-6 rounded-lg shadow-md transition-all duration-200 hover:shadow-lg disabled:opacity-60"
          >
            Lưu ({selected.length})
          </Button>
        </div>
      </div>
    </div>
  );
};
