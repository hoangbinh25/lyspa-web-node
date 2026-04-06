"use client";

import { useEffect, useMemo, useState } from "react";
import {
  X,
  User,
  Calendar,
  MapPin,
  Phone,
  Facebook,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useVietnamProvinces, useVietnamWards } from "@/queries/vietnam";

interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  tier: string;
  avatar?: string;
}

interface EditCustomerInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
  customer?: Customer;
  onSave: (data: any) => void;
}

export default function EditCustomerInfoModal({
  isOpen,
  onClose,
  customer,
  onSave,
}: EditCustomerInfoModalProps) {
  const [formData, setFormData] = useState({
    invoiceDate: "28/08/2025 21:53",
    notes: "",
    customerSearch: "",
    selectedCustomer: customer,
    isRetailCustomer: false,
    customerName: customer?.name || "",
    customerPhone: customer?.phone || "0904 614 146",
    customerAddress: customer?.address || "1409 Ct3",
    city: "Hà Nội",
    ward: "",
    deliveryAddress: "",
    email: customer?.email || "email@example.com",
    idCard: "",
    birthDay: "16",
    birthMonth: "1",
    birthYear: "1984",
    facebook: "facebook ID",
    customerGroup: "",
  });

  const [searchResults, setSearchResults] = useState<Customer[]>([]);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [selectedProvinceCode, setSelectedProvinceCode] = useState<number | undefined>(undefined);
  const [selectedWardCode, setSelectedWardCode] = useState<number | undefined>(undefined);
  const [provinceSearch, setProvinceSearch] = useState("");
  const [wardSearch, setWardSearch] = useState("");
  const { data: provincesData, isLoading: isLoadingProvinces } = useVietnamProvinces(
    provinceSearch,
    {
      enabled: isOpen,
    },
  );
  const { data: wardsData, isLoading: isLoadingWards } = useVietnamWards(
    selectedProvinceCode,
    wardSearch,
    {
      enabled: isOpen && typeof selectedProvinceCode === "number",
    },
  );
  const provinces = useMemo(() => provincesData || [], [provincesData]);
  const wards = useMemo(() => wardsData || [], [wardsData]);

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  useEffect(() => {
    if (!selectedProvinceCode && formData.city && provinces.length > 0) {
      const match = provinces.find(
        (province) => province.name.toLowerCase() === formData.city.toLowerCase()
      );
      if (match) setSelectedProvinceCode(match.code);
    }
  }, [formData.city, provinces, selectedProvinceCode]);

  useEffect(() => {
    if (!selectedWardCode && formData.ward && wards.length > 0) {
      const match = wards.find(
        (ward) => ward.name.toLowerCase() === formData.ward.toLowerCase()
      );
      if (match) setSelectedWardCode(match.code);
    }
  }, [formData.ward, selectedWardCode, wards]);

  const handleCustomerSearch = (searchTerm: string) => {
    setFormData((prev) => ({ ...prev, customerSearch: searchTerm }));
    if (searchTerm.length > 0) {
      // Mock search results - in real app, this would be an API call
      const mockResults = [
        {
          id: "1",
          name: "Phương Pham",
          phone: "0904 614 146",
          email: "phuong@example.com",
          address: "1409 Ct3 - Ba Đình - Hà Nội",
          tier: "Hạng Kim cương",
        },
      ];
      setSearchResults(
        mockResults.filter(
          (c) =>
            c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            c.phone.includes(searchTerm)
        )
      );
      setShowSearchResults(true);
    } else {
      setShowSearchResults(false);
    }
  };

  const handleSelectCustomer = (customer: Customer) => {
    setFormData((prev) => ({
      ...prev,
      selectedCustomer: customer,
      customerName: customer.name,
      customerPhone: customer.phone,
      customerAddress: customer.address,
      email: customer.email,
    }));
    setShowSearchResults(false);
  };

  const handleSave = () => {
    onSave(formData);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 px-6 py-4 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
                <User className="w-5 h-5 text-white" />
              </div>
              <h2 className="text-lg font-semibold text-gray-800">
                Thay đổi thông tin khách hàng
              </h2>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
          <div className="space-y-6">
            {/* Invoice Date */}
            <div className="grid grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Ngày hóa đơn
                </label>
                <div className="relative">
                  <Input
                    value={formData.invoiceDate}
                    onChange={(e) =>
                      handleInputChange("invoiceDate", e.target.value)
                    }
                    className="pr-10"
                  />
                  <Calendar className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                </div>
              </div>
              <div className="flex items-end">
                <Button className="bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white">
                  Tạo Đơn Hàng
                </Button>
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Ghi chú
              </label>
              <Textarea
                placeholder="Thông tin ghi chú"
                value={formData.notes}
                onChange={(e) => handleInputChange("notes", e.target.value)}
                className="min-h-[100px] resize-none"
              />
            </div>

            {/* Customer Search */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tìm khách hàng
              </label>
              <div className="relative">
                <Input
                  placeholder="Phương Pham"
                  value={formData.customerSearch}
                  onChange={(e) => handleCustomerSearch(e.target.value)}
                  className="pr-10"
                />
                <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />

                {showSearchResults && searchResults.length > 0 && (
                  <div className="absolute top-full left-0 right-0 bg-white border border-gray-200 rounded-lg shadow-lg z-10 mt-1">
                    {searchResults.map((customer) => (
                      <div
                        key={customer.id}
                        className="p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                        onClick={() => handleSelectCustomer(customer)}
                      >
                        <div className="font-medium text-gray-800">
                          {customer.name}
                        </div>
                        <div className="text-sm text-gray-600">
                          {customer.phone} • {customer.address}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 mt-3">
                <Checkbox
                  id="retail-customer"
                  checked={formData.isRetailCustomer}
                  onCheckedChange={(checked) =>
                    handleInputChange("isRetailCustomer", checked as boolean)
                  }
                />
                <label
                  htmlFor="retail-customer"
                  className="text-sm text-gray-700"
                >
                  Khách lẻ
                </label>
              </div>
            </div>

            {/* Selected Customer Info Display */}
            {formData.selectedCustomer && (
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center text-white font-semibold text-lg">
                    PP
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-gray-800">
                        Chị {formData.selectedCustomer.name}
                      </span>
                      <span className="bg-orange-500 text-white px-2 py-1 rounded text-xs">
                        Sửa thông tin KH
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-gray-600">
                      <div className="flex items-center gap-1">
                        <Phone className="w-4 h-4" />
                        {formData.selectedCustomer.phone}
                      </div>
                      <div className="flex items-center gap-1">
                        <MapPin className="w-4 h-4" />
                        {formData.selectedCustomer.address}
                      </div>
                      <span className="text-pink-600">
                        {formData.selectedCustomer.tier}
                      </span>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-500 hover:text-red-700"
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        selectedCustomer: null,
                      }))
                    }
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}

            {formData.selectedCustomer && (
              <div className="grid grid-cols-3 gap-4 bg-blue-50 p-4 rounded-lg">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Họ tên
                  </label>
                  <div className="flex gap-2">
                    <Select defaultValue="Nữ">
                      <SelectTrigger className="w-20">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Nam">Nam</SelectItem>
                        <SelectItem value="Nữ">Nữ</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input
                      value={formData.customerName}
                      onChange={(e) =>
                        handleInputChange("customerName", e.target.value)
                      }
                      className="flex-1"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Số điện thoại
                  </label>
                  <Input
                    value={formData.customerPhone}
                    onChange={(e) =>
                      handleInputChange("customerPhone", e.target.value)
                    }
                  />
                </div>
                <div></div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Địa chỉ
                  </label>
                  <div className="flex gap-2">
                    <div className="flex flex-col gap-2 min-w-[180px]">
                      <Input
                        value={provinceSearch}
                        onChange={(e) => setProvinceSearch(e.target.value)}
                        placeholder="Tìm tỉnh/thành..."
                      />
                      <Select
                        value={selectedProvinceCode?.toString() || ""}
                        onValueChange={(value) => {
                          const nextCode = value ? Number(value) : undefined;
                          setSelectedProvinceCode(nextCode);
                          setSelectedWardCode(undefined);
                          setWardSearch("");
                          const provinceName =
                            provinces.find((province) => province.code === nextCode)?.name || "";
                          handleInputChange("city", provinceName);
                          handleInputChange("ward", "");
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder={isLoadingProvinces ? "Đang tải..." : "Chọn tỉnh/thành"} />
                        </SelectTrigger>
                        <SelectContent>
                          {provinces.map((province) => (
                            <SelectItem key={province.code} value={province.code.toString()}>
                              {province.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex flex-col gap-2 min-w-[180px]">
                      <Input
                        value={wardSearch}
                        onChange={(e) => setWardSearch(e.target.value)}
                        placeholder="Tìm phường/xã..."
                        disabled={!selectedProvinceCode}
                      />
                      <Select
                        value={selectedWardCode?.toString() || ""}
                        onValueChange={(value) => {
                          const nextCode = value ? Number(value) : undefined;
                          setSelectedWardCode(nextCode);
                          const wardName =
                            wards.find((ward) => ward.code === nextCode)?.name || "";
                          handleInputChange("ward", wardName);
                        }}
                        disabled={!selectedProvinceCode || isLoadingWards}
                      >
                        <SelectTrigger>
                          <SelectValue
                            placeholder={
                              !selectedProvinceCode
                                ? "Chọn tỉnh/thành trước"
                                : isLoadingWards
                                  ? "Đang tải..."
                                  : "Chọn phường/xã"
                            }
                          />
                        </SelectTrigger>
                        <SelectContent>
                          {wards.map((ward) => (
                            <SelectItem key={ward.code} value={ward.code.toString()}>
                              {ward.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <Input
                      value={formData.customerAddress}
                      onChange={(e) =>
                        handleInputChange("customerAddress", e.target.value)
                      }
                      placeholder="1409 Ct3"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Delivery Information */}
            <div>
              <h3 className="text-base font-medium text-gray-800 mb-3">
                Thông tin giao hàng
              </h3>
              <div className="flex gap-4">
                <Input
                  placeholder="Địa chỉ giao hàng"
                  value={formData.deliveryAddress}
                  onChange={(e) =>
                    handleInputChange("deliveryAddress", e.target.value)
                  }
                  className="flex-1"
                />
                <Button className="bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white">
                  Nạp địa chỉ
                </Button>
              </div>
            </div>

            {/* Additional Information */}
            <div>
              <h3 className="text-base font-medium text-gray-800 mb-3">
                Thông tin bổ sung
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email
                  </label>
                  <Input
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleInputChange("email", e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Mã thẻ
                  </label>
                  <Input
                    value={formData.idCard}
                    onChange={(e) =>
                      handleInputChange("idCard", e.target.value)
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 mt-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Sinh Nhật
                  </label>
                  <Select
                    value={formData.birthDay}
                    onValueChange={(value) =>
                      handleInputChange("birthDay", value)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 31 }, (_, i) => (
                        <SelectItem key={i + 1} value={String(i + 1)}>
                          {i + 1}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Tháng
                  </label>
                  <Select
                    value={formData.birthMonth}
                    onValueChange={(value) =>
                      handleInputChange("birthMonth", value)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 12 }, (_, i) => (
                        <SelectItem key={i + 1} value={String(i + 1)}>
                          {i + 1}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Năm
                  </label>
                  <Input
                    value={formData.birthYear}
                    onChange={(e) =>
                      handleInputChange("birthYear", e.target.value)
                    }
                  />
                </div>
              </div>

              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Facebook
                </label>
                <div className="relative">
                  <Input
                    value={formData.facebook}
                    onChange={(e) =>
                      handleInputChange("facebook", e.target.value)
                    }
                    className="pl-10"
                  />
                  <Facebook className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-blue-600" />
                </div>
              </div>
            </div>

            {/* Customer Group */}
            <div>
              <div className="flex items-center justify-between">
                <label className="block text-sm font-medium text-gray-700">
                  Nhóm khách hàng
                </label>
                <Button
                  variant="link"
                  className="text-blue-600 hover:text-blue-800 p-0"
                >
                  Thêm nhóm khách hàng
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-gray-100 px-6 py-4 bg-gray-50">
          <div className="flex justify-end gap-3">
            <Button
              variant="outline"
              onClick={onClose}
              className="px-6 bg-transparent"
            >
              Đóng
            </Button>
            <Button
              onClick={handleSave}
              className="bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white px-6"
            >
              Thay đổi đơn hàng
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
