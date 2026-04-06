"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Input } from "@/components/ui/input";
import { Star, SettingsIcon, Users, DollarSign, Award } from "lucide-react";
import { NumberInput } from "../ui/number-input";

interface AdvancedCommissionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (settings: any) => void;
}

export function AdvancedCommissionModal({
  open,
  onOpenChange,
  onSave,
}: AdvancedCommissionModalProps) {
  const [settings, setSettings] = useState({
    serviceCommission: "origin",
    productCommission: "origin",
    consultingCommission: "origin",
    discountCalculation: "after",
    discountApplication: "all",
    loyaltyTiers: [
      { stars: 1, label: "Rất kém", value: 100 },
      { stars: 2, label: "Kém", value: 100 },
      { stars: 3, label: "Trung bình", value: 100 },
      { stars: 4, label: "Tốt", value: 100 },
      { stars: 5, label: "Rất tốt", value: 100 },
    ],
  });

  const handleSave = () => {
    onSave(settings);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="min-w-[80vw] max-w-7xl h-[90vh] flex flex-col p-0">
        <DialogHeader className="bg-gradient-to-r from-purple-50 to-indigo-50 px-6 py-3 border-b border-purple-100 flex-shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl flex items-center justify-center">
              <SettingsIcon className="w-5 h-5 text-white" />
            </div>
            <div>
              <DialogTitle className="text-xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">
                Cài đặt nâng cao
              </DialogTitle>
              <p className="text-xs text-slate-600">
                Tùy chỉnh chi tiết cách tính hoa hồng
              </p>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 px-6 py-4 grid grid-cols-2 gap-4 overflow-hidden">
          {/* Left Column */}
          <div className="space-y-4 flex flex-col">
            <div className="bg-white border border-slate-200 rounded-lg p-4 flex-1">
              <div className="flex items-center space-x-2 mb-3">
                <div className="w-8 h-8 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-lg flex items-center justify-center">
                  <Users className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-800">
                    Cách tính hoa hồng khi nhiều nhân viên
                  </h3>
                  <p className="text-xs text-slate-500">
                    Áp dụng khi số lượng nhân viên tham gia nhiều hơn tiêu chuẩn
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {/* Hoa hồng dịch vụ */}
                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-slate-700 flex items-center space-x-1">
                    <div className="w-1.5 h-1.5 bg-cyan-500 rounded-full"></div>
                    <span>Hoa hồng dịch vụ</span>
                  </Label>
                  <RadioGroup
                    value={settings.serviceCommission}
                    onValueChange={(value) =>
                      setSettings({ ...settings, serviceCommission: value })
                    }
                    className="space-y-2"
                  >
                    <div
                      className={`flex items-center space-x-2 p-2.5 rounded-lg border-2 transition-all cursor-pointer ${
                        settings.serviceCommission === "origin"
                          ? "border-cyan-500 bg-cyan-50 shadow-sm"
                          : "border-slate-200 hover:border-cyan-300 hover:bg-slate-50"
                      }`}
                      onClick={() =>
                        setSettings({
                          ...settings,
                          serviceCommission: "origin",
                        })
                      }
                    >
                      <RadioGroupItem
                        value="origin"
                        id="service-origin"
                        className="mt-0"
                      />
                      <Label
                        htmlFor="service-origin"
                        className="text-xs cursor-pointer font-medium flex-1"
                      >
                        Giữ nguyên hoa hồng dịch vụ
                      </Label>
                    </div>
                    <div
                      className={`flex items-center space-x-2 p-2.5 rounded-lg border-2 transition-all cursor-pointer ${
                        settings.serviceCommission === "divide"
                          ? "border-cyan-500 bg-cyan-50 shadow-sm"
                          : "border-slate-200 hover:border-cyan-300 hover:bg-slate-50"
                      }`}
                      onClick={() =>
                        setSettings({
                          ...settings,
                          serviceCommission: "divide",
                        })
                      }
                    >
                      <RadioGroupItem
                        value="divide"
                        id="service-divide"
                        className="mt-0"
                      />
                      <Label
                        htmlFor="service-divide"
                        className="text-xs cursor-pointer font-medium flex-1"
                      >
                        Chia đều hoa hồng dịch vụ theo nhóm
                      </Label>
                    </div>
                  </RadioGroup>
                </div>

                {/* Hoa hồng bán sản phẩm / thẻ */}
                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-slate-700 flex items-center space-x-1">
                    <div className="w-1.5 h-1.5 bg-green-500 rounded-full"></div>
                    <span>Hoa hồng bán sản phẩm / thẻ</span>
                  </Label>
                  <RadioGroup
                    value={settings.productCommission}
                    onValueChange={(value) =>
                      setSettings({ ...settings, productCommission: value })
                    }
                    className="space-y-2"
                  >
                    <div
                      className={`flex items-center space-x-2 p-2.5 rounded-lg border-2 transition-all cursor-pointer ${
                        settings.productCommission === "origin"
                          ? "border-green-500 bg-green-50 shadow-sm"
                          : "border-slate-200 hover:border-green-300 hover:bg-slate-50"
                      }`}
                      onClick={() =>
                        setSettings({
                          ...settings,
                          productCommission: "origin",
                        })
                      }
                    >
                      <RadioGroupItem
                        value="origin"
                        id="product-origin"
                        className="mt-0"
                      />
                      <Label
                        htmlFor="product-origin"
                        className="text-xs cursor-pointer font-medium flex-1"
                      >
                        Giữ nguyên hoa hồng bán hàng
                      </Label>
                    </div>
                    <div
                      className={`flex items-center space-x-2 p-2.5 rounded-lg border-2 transition-all cursor-pointer ${
                        settings.productCommission === "divide"
                          ? "border-green-500 bg-green-50 shadow-sm"
                          : "border-slate-200 hover:border-green-300 hover:bg-slate-50"
                      }`}
                      onClick={() =>
                        setSettings({
                          ...settings,
                          productCommission: "divide",
                        })
                      }
                    >
                      <RadioGroupItem
                        value="divide"
                        id="product-divide"
                        className="mt-0"
                      />
                      <Label
                        htmlFor="product-divide"
                        className="text-xs cursor-pointer font-medium flex-1"
                      >
                        Chia đều hoa hồng
                      </Label>
                    </div>
                  </RadioGroup>
                </div>

                {/* Hoa hồng tư vấn */}
                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-slate-700 flex items-center space-x-1">
                    <div className="w-1.5 h-1.5 bg-purple-500 rounded-full"></div>
                    <span>Hoa hồng tư vấn</span>
                  </Label>
                  <RadioGroup
                    value={settings.consultingCommission}
                    onValueChange={(value) =>
                      setSettings({ ...settings, consultingCommission: value })
                    }
                    className="space-y-2"
                  >
                    <div
                      className={`flex items-center space-x-2 p-2.5 rounded-lg border-2 transition-all cursor-pointer ${
                        settings.consultingCommission === "origin"
                          ? "border-purple-500 bg-purple-50 shadow-sm"
                          : "border-slate-200 hover:border-purple-300 hover:bg-slate-50"
                      }`}
                      onClick={() =>
                        setSettings({
                          ...settings,
                          consultingCommission: "origin",
                        })
                      }
                    >
                      <RadioGroupItem
                        value="origin"
                        id="consulting-origin"
                        className="mt-0"
                      />
                      <Label
                        htmlFor="consulting-origin"
                        className="text-xs cursor-pointer font-medium flex-1"
                      >
                        Giữ nguyên hoa hồng tư vấn
                      </Label>
                    </div>
                    <div
                      className={`flex items-center space-x-2 p-2.5 rounded-lg border-2 transition-all cursor-pointer ${
                        settings.consultingCommission === "divide"
                          ? "border-purple-500 bg-purple-50 shadow-sm"
                          : "border-slate-200 hover:border-purple-300 hover:bg-slate-50"
                      }`}
                      onClick={() =>
                        setSettings({
                          ...settings,
                          consultingCommission: "divide",
                        })
                      }
                    >
                      <RadioGroupItem
                        value="divide"
                        id="consulting-divide"
                        className="mt-0"
                      />
                      <Label
                        htmlFor="consulting-divide"
                        className="text-xs cursor-pointer font-medium flex-1"
                      >
                        Chia đều hoa hồng tư vấn
                      </Label>
                    </div>
                  </RadioGroup>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-4 flex-1">
              <div className="flex items-center space-x-2 mb-3">
                <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-red-600 rounded-lg flex items-center justify-center">
                  <DollarSign className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-800">
                    Cài đặt thời điểm tính hoa hồng
                  </h3>
                  <p className="text-xs text-slate-500">
                    Cách áp dụng giảm giá khi tính hoa hồng
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-slate-700">
                    Cài đặt thời điểm tính hoa hồng
                  </Label>
                  <RadioGroup
                    value={settings.discountCalculation}
                    onValueChange={(value) =>
                      setSettings({ ...settings, discountCalculation: value })
                    }
                    className="space-y-2"
                  >
                    <div
                      className={`flex items-center space-x-2 p-2.5 rounded-lg border-2 transition-all cursor-pointer ${
                        settings.discountCalculation === "before"
                          ? "border-orange-500 bg-orange-50 shadow-sm"
                          : "border-slate-200 hover:border-orange-300 hover:bg-slate-50"
                      }`}
                      onClick={() =>
                        setSettings({
                          ...settings,
                          discountCalculation: "before",
                        })
                      }
                    >
                      <RadioGroupItem
                        value="before"
                        id="before-discount"
                        className="mt-0"
                      />
                      <Label
                        htmlFor="before-discount"
                        className="text-xs cursor-pointer font-medium flex-1"
                      >
                        Tính hoa hồng sau khi áp dụng giảm giá
                      </Label>
                    </div>
                    <div
                      className={`flex items-center space-x-2 p-2.5 rounded-lg border-2 transition-all cursor-pointer ${
                        settings.discountCalculation === "after"
                          ? "border-orange-500 bg-orange-50 shadow-sm"
                          : "border-slate-200 hover:border-orange-300 hover:bg-slate-50"
                      }`}
                      onClick={() =>
                        setSettings({
                          ...settings,
                          discountCalculation: "after",
                        })
                      }
                    >
                      <RadioGroupItem
                        value="after"
                        id="after-discount"
                        className="mt-0"
                      />
                      <Label
                        htmlFor="after-discount"
                        className="text-xs cursor-pointer font-medium flex-1"
                      >
                        Tính hoa hồng trước khi áp dụng giảm giá
                      </Label>
                    </div>
                  </RadioGroup>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-slate-700">
                    Các loại giảm giá áp dụng khi tính hoa hồng
                  </Label>
                  <RadioGroup
                    value={settings.discountApplication}
                    onValueChange={(value) =>
                      setSettings({ ...settings, discountApplication: value })
                    }
                    className="space-y-2"
                  >
                    <div
                      className={`flex items-center space-x-2 p-2.5 rounded-lg border-2 transition-all cursor-pointer ${
                        settings.discountApplication === "product-only"
                          ? "border-orange-500 bg-orange-50 shadow-sm"
                          : "border-slate-200 hover:border-orange-300 hover:bg-slate-50"
                      }`}
                      onClick={() =>
                        setSettings({
                          ...settings,
                          discountApplication: "product-only",
                        })
                      }
                    >
                      <RadioGroupItem
                        value="product-only"
                        id="product-only"
                        className="mt-0"
                      />
                      <Label
                        htmlFor="product-only"
                        className="text-xs cursor-pointer font-medium flex-1"
                      >
                        Chỉ áp dụng giảm giá trên tổng sản phẩm dịch vụ
                      </Label>
                    </div>
                    <div
                      className={`flex items-center space-x-2 p-2.5 rounded-lg border-2 transition-all cursor-pointer ${
                        settings.discountApplication === "all"
                          ? "border-orange-500 bg-orange-50 shadow-sm"
                          : "border-slate-200 hover:border-orange-300 hover:bg-slate-50"
                      }`}
                      onClick={() =>
                        setSettings({
                          ...settings,
                          discountApplication: "all",
                        })
                      }
                    >
                      <RadioGroupItem
                        value="all"
                        id="all-discounts"
                        className="mt-0"
                      />
                      <Label
                        htmlFor="all-discounts"
                        className="text-xs cursor-pointer font-medium flex-1"
                      >
                        Áp dụng cho cả giảm giá trên sản phẩm dịch vụ và giảm
                        giá trên tổng hóa đơn
                      </Label>
                    </div>
                  </RadioGroup>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Loyalty Tiers */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col">
            <div className="flex items-center space-x-2 mb-3">
              <div className="w-8 h-8 bg-gradient-to-br from-yellow-500 to-amber-600 rounded-lg flex items-center justify-center">
                <Award className="w-4 h-4 text-white" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-800">
                  Hoa hồng theo hạng khách hàng
                </h3>
                <p className="text-xs text-slate-500">
                  Điều chỉnh tỷ lệ hoa hồng dựa trên phân loại khách hàng
                </p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto">
              <table className="w-full">
                <thead className="bg-slate-100 sticky top-0">
                  <tr>
                    <th className="text-left text-xs font-semibold text-slate-700 p-2 rounded-tl-lg">
                      Đánh giá
                    </th>
                    <th className="text-center text-xs font-semibold text-slate-700 p-2">
                      Hạng
                    </th>
                    <th className="text-right text-xs font-semibold text-slate-700 p-2 rounded-tr-lg">
                      Tỷ lệ (%)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {settings.loyaltyTiers.map((tier, index) => (
                    <tr
                      key={index}
                      className="border-b border-slate-100 hover:bg-slate-50 transition-colors"
                    >
                      <td className="p-2">
                        <div className="flex items-center space-x-1">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`w-3 h-3 ${
                                i < tier.stars
                                  ? "fill-yellow-400 text-yellow-400"
                                  : "fill-slate-300 text-slate-300"
                              }`}
                            />
                          ))}
                        </div>
                      </td>
                      <td className="p-2 text-center">
                        <span className="text-xs font-medium text-slate-700">
                          {tier.label}
                        </span>
                      </td>
                      <td className="p-2">
                        <div className="flex items-center justify-end space-x-1">
                          <NumberInput
                            value={tier.value}
                            onChange={(value) => {
                              const newTiers = [...settings.loyaltyTiers];
                              newTiers[index].value = Number(value);
                              setSettings({
                                ...settings,
                                loyaltyTiers: newTiers,
                              });
                            }}
                            className="w-16 text-center font-semibold h-7 text-xs"
                            min="0"
                            max="200"
                            step={0.1}
                            maxDecimal={2}
                          />
                          <span className="text-xs font-medium text-slate-600">
                            %
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="flex justify-between items-center px-6 py-3 border-t border-slate-200 bg-slate-50 flex-shrink-0">
          <p className="text-xs text-slate-500">
            Các thay đổi sẽ được áp dụng cho tất cả cấu hình
          </p>
          <div className="flex space-x-3">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="px-4 h-9 text-sm"
            >
              Hủy
            </Button>
            <Button
              onClick={handleSave}
              className="bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700 px-4 h-9 text-sm"
            >
              Lưu & đóng
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
