"use client";

import { Button } from "@/components/ui/button";
import { DateRangePicker } from "@/components/ui/date-range";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { IAdvancedSearchParams } from "@/lib/api/customers";
import { GroupListItem } from "@/lib/api/group";
import { IProductListItem } from "@/lib/api/product";
import { IServiceListItem } from "@/lib/api/service";
import { IVoucherItem } from "@/lib/api/voucher";
import { BirthdayFilter, BirthdayFilterOptions } from "@/lib/types/customer";
import { CardType } from "@/lib/types/voucher";
import { useGroupsQuery } from "@/queries/group";
import { useGetListProduct } from "@/queries/product";
import { useGetServiceList } from "@/queries/service";
import { useGetVouchers } from "@/queries/voucher";
import { Filter, Search, X } from "lucide-react";
import { useState } from "react";
import type { DateRange } from "react-day-picker";

interface AdvancedCustomerSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyFilters: (filters: IAdvancedSearchParams) => void;
  onResetFilters: () => void;
}

export function AdvancedCustomerSearchModal({
  isOpen,
  onClose,
  onApplyFilters,
  onResetFilters,
}: AdvancedCustomerSearchModalProps) {
  const [filters, setFilters] = useState<IAdvancedSearchParams>({});
  const { data: groups } = useGroupsQuery({
    page_size: 50,
    text_search: "",
  });
  const groupsData = groups?.pages?.flatMap((page) => page.items) || [];

  const { data: cards } = useGetVouchers({
    page_size: 50,
    text_search: "",
  });
  const cardsData = cards?.pages?.flatMap((page) => page.items) || [];

  const { data: services } = useGetServiceList({
    page_size: 50,
    text_search: "",
  });

  const servicesData = services?.pages?.flatMap((page) => page.items) || [];

  const { data: products } = useGetListProduct({
    page_size: 50,
    text_search: "",
  });

  const productsData = products?.pages?.flatMap((page) => page.items) || [];

  if (!isOpen) return null;

  const toEndOfDayIso = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999).toISOString();

  const handleApply = () => {
    onApplyFilters(filters);
    onClose();
  };

  const handleReset = () => {
    setFilters({});
    onResetFilters();
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-2xl w-[800px] max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-100 bg-gradient-to-r from-blue-50 to-indigo-50">
          <h2 className="text-xl font-semibold text-[#323130] flex items-center">
            <Filter className="w-5 h-5 mr-2 text-blue-600" />
            Tìm kiếm nâng cao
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

        {/* Content */}
        <div className="p-6 max-h-[calc(90vh-140px)] overflow-y-auto">
          <div className="grid grid-cols-2 gap-6">
            {/* Left Column */}
            <div className="space-y-4">
              {/* Customer Group */}
              <div className="space-y-2">
                <Label className="text-sm font-medium text-gray-700">
                  1. Nhóm khách hàng
                </Label>
                <Select
                  value={filters.group_ids?.[0]?.toString()}
                  onValueChange={(value) =>
                    setFilters({ ...filters, group_ids: [Number(value)] })
                  }
                >
                  <SelectTrigger className="w-full ring-1 ring-slate-200">
                    <SelectValue placeholder="Chọn nhóm khách hàng" />
                  </SelectTrigger>
                  <SelectContent>
                    {groupsData.map((group: GroupListItem) => (
                      <SelectItem key={group.id} value={group.id.toString()}>
                        {group.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Service Card */}
              <div className="space-y-2">
                <Label className="text-sm font-medium text-gray-700">
                  2. Thẻ dịch vụ
                </Label>
                <Select
                  value={filters.used_voucher_ids?.[0]?.toString()}
                  onValueChange={(value) =>
                    setFilters({
                      ...filters,
                      used_voucher_ids: [Number(value)],
                    })
                  }
                >
                  <SelectTrigger className="w-full ring-1 ring-slate-200">
                    <SelectValue placeholder="Chọn loại thẻ dịch vụ" />
                  </SelectTrigger>
                  <SelectContent>
                    {cardsData.map((card: IVoucherItem) => (
                      <SelectItem
                        key={card.id}
                        value={card.id.toString()}
                        className="cursor-pointer hover:text-white "
                      >
                        <div className="">
                          <p className="font-medium">{card.name}</p>
                          <p className="text-sm">
                            (
                            {card.type === CardType.ByAmount
                              ? "Thẻ tiền"
                              : card.type === CardType.ByUsageCount
                              ? "Thẻ số lần "
                              : "Thẻ combo"}
                            )
                          </p>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Debt Range */}
              <div className="space-y-2">
                <Label className="text-sm font-medium text-gray-700">
                  3. Khoảng nợ (VNĐ)
                </Label>
                <div className="flex space-x-2">
                  <Input
                    type="number"
                    placeholder="Từ"
                    value={filters.min_debt || ""}
                    onChange={(e) =>
                      setFilters({
                        ...filters,
                        min_debt: Number(e.target.value) || undefined,
                      })
                    }
                    className="flex-1 ring-1 ring-slate-200"
                  />
                  <Input
                    type="number"
                    placeholder="Đến"
                    value={filters.max_debt || ""}
                    onChange={(e) =>
                      setFilters({
                        ...filters,
                        max_debt: Number(e.target.value) || undefined,
                      })
                    }
                    className="flex-1 ring-1 ring-slate-200"
                  />
                </div>
              </div>

              {/* Debt Date Range */}
              <div className="space-y-2">
                <Label className="text-sm font-medium text-gray-700">
                  3b. Khoảng thời gian tính nợ
                </Label>
                <DateRangePicker
                  className="flex items-center w-full"
                  buttonClassName="w-full justify-between"
                  value={
                    filters.debt_from_date
                      ? ({
                          from: new Date(filters.debt_from_date),
                          to: filters.debt_to_date
                            ? new Date(filters.debt_to_date)
                            : undefined,
                        } as DateRange)
                      : undefined
                  }
                  onChange={(range) =>
                    setFilters({
                      ...filters,
                      debt_from_date: range?.from
                        ? range.from.toISOString()
                        : undefined,
                      debt_to_date: range?.to
                        ? toEndOfDayIso(range.to)
                        : undefined,
                    })
                  }
                />
                <p className="text-xs text-gray-500">
                  Lọc nợ theo đơn hàng trong khoảng thời gian này
                </p>
              </div>

            </div>

            {/* Right Column */}
            <div className="space-y-4">
              {/* Birthday Filter */}
              <div className="space-y-2">
                <Label className="text-sm font-medium text-gray-700">
                  4. Khách hàng có sinh nhật
                </Label>
                <Select
                  value={filters.birthday_filter?.toString()}
                  onValueChange={(value: string) =>
                    setFilters({
                      ...filters,
                      birthday_filter: Number(value) as BirthdayFilter,
                    })
                  }
                >
                  <SelectTrigger className="w-full ring-1 ring-slate-200">
                    <SelectValue placeholder="Chọn khoảng thời gian" />
                  </SelectTrigger>
                  <SelectContent>
                    {BirthdayFilterOptions.map((option) => (
                      <SelectItem
                        key={option.value}
                        value={option.value.toString()}
                      >
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Used Service/Product */}
              <div className="space-y-2">
                <Label className="text-sm font-medium text-gray-700">
                  5. Dịch vụ đã sử dụng
                </Label>
                <Select
                  value={filters.service_ids?.[0]?.toString()}
                  onValueChange={(value) =>
                    setFilters({ ...filters, service_ids: [Number(value)] })
                  }
                >
                  <SelectTrigger className="w-full ring-1 ring-slate-200">
                    <SelectValue placeholder="Chọn dịch vụ" />
                  </SelectTrigger>
                  <SelectContent>
                    {servicesData?.map((service: IServiceListItem) => (
                      <SelectItem
                        key={service.id}
                        value={service.id.toString()}
                      >
                        {service.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium text-gray-700">
                  6. Sản phẩm đã sử dụng
                </Label>
                <Select
                  value={filters.product_ids?.[0]?.toString()}
                  onValueChange={(value) =>
                    setFilters({ ...filters, product_ids: [Number(value)] })
                  }
                >
                  <SelectTrigger className="w-full ring-1 ring-slate-200">
                    <SelectValue placeholder="Chọn sản phẩm" />
                  </SelectTrigger>
                  <SelectContent>
                    {productsData?.map((product: IProductListItem) => (
                      <SelectItem
                        key={product.id}
                        value={product.id.toString()}
                      >
                        {product.product_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Revenue Range */}
              <div className="space-y-2">
                <Label className="text-sm font-medium text-gray-700">
                  7. Khoảng doanh số mua hàng (VNĐ)
                </Label>
                <div className="flex space-x-2">
                  <Input
                    type="number"
                    placeholder="Từ"
                    value={filters.min_sales || ""}
                    onChange={(e) =>
                      setFilters({
                        ...filters,
                        min_sales: Number(e.target.value) || undefined,
                      })
                    }
                    className="flex-1 ring-1 ring-slate-200"
                  />
                  <Input
                    type="number"
                    placeholder="Đến"
                    value={filters.max_sales || ""}
                    onChange={(e) =>
                      setFilters({
                        ...filters,
                        max_sales: Number(e.target.value) || undefined,
                      })
                    }
                    className="flex-1 ring-1 ring-slate-200"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-100 bg-gray-50/50 flex justify-between">
          <Button
            variant="outline"
            onClick={handleReset}
            className="px-6 rounded-lg border-gray-300 hover:bg-gray-400 bg-transparent"
          >
            Đặt lại
          </Button>
          <div className="flex space-x-3">
            <Button
              variant="outline"
              onClick={onClose}
              className="px-6 rounded-lg border-gray-300 hover:bg-gray-400 bg-transparent"
            >
              <X className="w-4 h-4 mr-2" />
              Hủy
            </Button>
            <Button
              onClick={handleApply}
              className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 to-blue-700 text-white px-6 rounded-lg shadow-md transition-all duration-200 hover:shadow-lg"
            >
              <Search className="w-4 h-4 mr-2" />
              Áp dụng
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
