import { IVoucher } from "@/lib/api/voucher";
import {
  CardType,
  getComboItemKey,
  getComboItemName,
  getComboItemTypeLabel,
  IServiceCombo,
} from "@/lib/types/voucher";
import { queryClient } from "@/queries";
import {
  useCreateVoucher,
  useGetVoucherById,
  useGetVoucherType,
  useUpdateVoucher,
} from "@/queries/voucher";
import { PlusIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { SelectServiceCardsModal } from "./select-service-cards-modal";
import { formatCurrencyVND } from "@/lib/utils/currency";
import { NumberInput } from "../ui/number-input";

const SERVICE_DURATION_OPTIONS = Array.from({ length: 36 }, (_, index) => (index + 1) * 5);

// Create Service Card Modal Component
function CreateServiceCardModal({
  isOpen,
  onClose,
  id,
  cardData,
}: {
  isOpen: boolean;
  onClose: () => void;
  cardData?: IVoucher;
  id: number;
}) {
  if (!isOpen) return null;

  const isEdit = !!id;
  const { data: voucher } = useGetVoucherById(id);
  const [formData, setFormData] = useState<IVoucher>({
    id,
    code: voucher?.code || "",
    name: voucher?.name || "",
    english_name: voucher?.english_name || "",
    price: voucher?.price || 0,
    allow_edit_on_checkout: voucher?.is_display_in_cashier || false,
    amount: voucher?.amount || 0,
    color_hex: voucher?.color_hex || "#3b82f6",
    type: voucher?.type || 0,
    usage_count: voucher?.usage_count || 0,
    unlimited_usage: voucher?.unlimited_usage || false,
    valid_from: voucher?.valid_from || 0,
    months: voucher?.months || 12,
    days: voucher?.days || 0,
    service_duration_per_use:
      voucher?.service_duration_per_use.toString() || "30",
    unit_service_value: voucher?.unit_service_value || 0,
    auto_calc_unit_value_from_price_and_usage:
      voucher?.auto_calc_unit_value_from_price_and_usage || false,
    reduce_commission_proportionally_when_discounted:
      voucher?.reduce_commission_proportionally_when_discounted || false,
    combo_items: voucher?.combo_items || voucher?.services || [],
  });

  const [showServiceModal, setShowServiceModal] = useState(false);

  const { data: cardTypes } = useGetVoucherType();
  const { mutate: createVoucher } = useCreateVoucher();
  const { mutate: updateVoucher } = useUpdateVoucher();

  useEffect(() => {
    if (!!voucher) {
      setFormData((prev) => ({
        ...prev,
        code: voucher?.code,
        name: voucher?.name,
        description: voucher?.description,
        english_name: voucher?.english_name,
        price: voucher?.price,
        allow_edit_on_checkout: voucher?.is_display_in_cashier || false,
        color_hex: voucher?.color_hex,
        type: voucher?.type,
        usage_count: voucher?.usage_count,
        unlimited_usage: voucher?.unlimited_usage,
        valid_from: voucher?.valid_from,
        months: voucher?.months,
        days: voucher?.days,
        service_duration_per_use: voucher?.service_duration_per_use.toString(),
        unit_service_value: voucher?.unit_service_value,
        auto_calc_unit_value_from_price_and_usage:
          voucher?.auto_calc_unit_value_from_price_and_usage,
        reduce_commission_proportionally_when_discounted:
          voucher?.reduce_commission_proportionally_when_discounted,
        combo_items: voucher?.combo_items || voucher?.services,
      }));
    }
  }, [voucher]);

  const colorOptions = [
    "#3b82f6",
    "#ef4444",
    "#10b981",
    "#8b5cf6",
    "#06b6d4",
    "#f59e0b",
  ];

  const handleSave = () => {
    if (formData.type === CardType.Combo) {
      const comboItems = formData.combo_items || [];
      if (!comboItems.length) {
        toast("Vui lòng chọn ít nhất 1 hạng mục cho thẻ combo", {
          duration: 3000,
        });
        return;
      }
      const hasInvalidQuantity = comboItems.some((item) => !item.quantity || item.quantity <= 0);
      if (hasInvalidQuantity) {
        toast("Số lượng của từng hạng mục phải lớn hơn 0", {
          duration: 3000,
        });
        return;
      }
    }

    //filter if field is null or undefined or empty string
    const filteredData = Object.fromEntries(
      Object.entries(formData).filter(([_, value]) => value !== "")
    );
    const normalizedMonths =
      typeof formData.months === "number" && formData.months > 0
        ? formData.months
        : null;
    const normalizedDays =
      typeof formData.days === "number" && formData.days > 0
        ? formData.days
        : null;

    const payload = {
      ...filteredData,
      months: normalizedMonths,
      days: normalizedDays,
      services: formData.type === CardType.Combo ? formData.combo_items || [] : filteredData.services,
    } as Partial<IVoucher>;
    delete payload.combo_items;

    if (isEdit) {
      updateVoucher(payload, {
        onSuccess: () => {
          // Invalidate queries that contain 'vouchers' in the key
          const allQueries = queryClient.getQueryCache().getAll();
          allQueries.forEach((query) => {
            if (
              query.queryKey.some((key) =>
                key?.toString()?.includes("vouchers")
              )
            ) {
              queryClient.invalidateQueries({ queryKey: query.queryKey });
            }
          });
          toast("Cập nhật thẻ thành công", {
            duration: 3000,
          });
          queryClient.invalidateQueries({ queryKey: ["voucher", id] });
          queryClient.invalidateQueries({ queryKey: ["voucher-type"] });
          onClose();
        },
        onError: (error) => {
          console.error("Error updating voucher:", error);
        },
      });
      return;
    }
    createVoucher(payload, {
      onSuccess: () => {
        // Invalidate queries that contain 'vouchers' in the key
        const allQueries = queryClient.getQueryCache().getAll();
        allQueries.forEach((query) => {
          if (
            query.queryKey.some((key) => key?.toString()?.includes("vouchers"))
          ) {
            queryClient.invalidateQueries({ queryKey: query.queryKey });
          }
        });
        queryClient.invalidateQueries({ queryKey: ["voucher-type"] });
        toast("Thêm thẻ thành công", {
          duration: 3000,
        });
        onClose();
      },
      onError: (error) => {
        console.error("Error creating voucher:", error);
      },
    });
  };

  const handleCancel = () => {
    console.log(" Cancelling card creation");
    onClose();
  };

  const handleRemoveService = (index: number) => {
    if (!formData.combo_items) return;
    const newItems = [...formData.combo_items];
    newItems.splice(index, 1);
    setFormData({ ...formData, combo_items: newItems });
  };

  const handleUpdateComboService = (
    index: number,
    changes: Partial<IServiceCombo>
  ) => {
    setFormData((prev) => ({
      ...prev,
      combo_items: (prev.combo_items || []).map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...changes } : item
      ),
    }));
  };

  const getComboServiceTotal = (service: IServiceCombo) => {
    const quantity = Number(service.quantity || 0);
    const unitPrice = Number(service.unit_price || 0);
    return quantity * unitPrice;
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white scrollbar-thin rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-800">
            {cardData ? "Chỉnh sửa thẻ dịch vụ" : "Tạo thẻ dịch vụ"}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-xl font-bold"
          >
            ×
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Basic Information */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Mã Dịch vụ
              </label>
              <Input
                readOnly
                value={formData.code}
                placeholder="Mã Dịch vụ"
                className="bg-white border-gray-200 focus:border-[#4a90e2] focus:ring-[#4a90e2]"
              />
              <p className="text-xs text-red-500 mt-1">
                * Chú ý: Hệ thống sẽ tự sinh mã
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Tên thẻ <span className="text-red-500">*</span>
              </label>
              <Input
                defaultValue={formData?.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder="Tên thẻ"
                className="bg-white border-gray-200 focus:border-[#4a90e2] focus:ring-[#4a90e2]"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Tên tiếng Anh
              </label>
              <Input
                defaultValue={formData?.english_name}
                onChange={(e) =>
                  setFormData({ ...formData, english_name: e.target.value })
                }
                placeholder="Nhập tên thẻ trong tiếng Anh"
                className="bg-white border-gray-200 focus:border-[#4a90e2] focus:ring-[#4a90e2]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Mô tả chức năng thẻ
              </label>
              <Input
                defaultValue={formData?.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder="Mô tả chức năng thẻ"
                className="bg-white border-gray-200 focus:border-[#4a90e2] focus:ring-[#4a90e2]"
              />
            </div>
          </div>
          {/* Price and Color */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Giá bán thẻ <span className="text-red-500">*</span>
              </label>
              <div className="flex items-center space-x-2 flex-nowrap">
                <NumberInput
                  value={formData?.price ?? voucher?.price}
                  onChange={(value) =>
                    setFormData({ ...formData, price: value })
                  }
                  isMoney
                />
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    defaultChecked={formData?.allow_edit_on_checkout}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        allow_edit_on_checkout: e.target.checked,
                      })
                    }
                    className="rounded border-gray-300"
                  />
                  <span className="text-sm w-40 text-gray-600">
                    Sửa khi thanh toán
                  </span>
                </label>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Màu thẻ
              </label>
              <div className="flex items-center space-x-2">
                {colorOptions.map((color) => (
                  <button
                    key={color}
                    onClick={() =>
                      setFormData({ ...formData, color_hex: color || "" })
                    }
                    className={`w-8 h-8 rounded border-2 ${formData?.color_hex === color
                      ? "border-gray-800"
                      : "border-gray-300"
                      }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>
          </div>
          {/* Card Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Loại thẻ
            </label>
            <div className="flex space-x-2">
              {cardTypes?.items?.map((type) => (
                <Button
                  key={type.value}
                  onClick={() => setFormData({ ...formData, type: type.value })}
                  className={`px-4 py-2 text-sm font-medium rounded transition-colors ${formData?.type === type.value
                    ? "bg-gradient-to-r from-[#4a90e2] to-[#3f7bc0] text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                >
                  {type.name}
                </Button>
              ))}
            </div>
          </div>

          {formData?.type === 1 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Số tiền trong thẻ <span className="text-red-500">*</span>
              </label>
              <div className="flex items-center space-x-4">
                {/* <Input
                  type="number"
                  defaultValue={formData?.amount || 0}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      amount: Number(e.target.value),
                    })
                  }
                  placeholder="0"
                  className="w-32 bg-white border-gray-200 focus:border-[#4a90e2] focus:ring-[#4a90e2]"
                />
                <span className="text-sm text-gray-600">đ</span> */}
                <NumberInput
                  value={formData?.amount || 0}
                  onChange={(value) =>
                    setFormData({
                      ...formData,
                      amount: value,
                    })
                  }
                  isMoney
                />
              </div>
            </div>
          )}
          {/* Usage Count (for treatment cards) */}
          {formData?.type === 0 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Tổng số lần sử dụng <span className="text-red-500">*</span>
              </label>
              <div className="flex items-center space-x-4">
                <Input
                  type="number"
                  defaultValue={formData?.usage_count || 0}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      usage_count: Number(e.target.value),
                    })
                  }
                  placeholder="0"
                  disabled={formData.unlimited_usage}
                  className="w-32 bg-white border-gray-200 focus:border-[#4a90e2] focus:ring-[#4a90e2]"
                />
                <span className="text-sm text-gray-600">Lần</span>
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={formData?.unlimited_usage ?? false}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        unlimited_usage: e.target.checked,
                      })
                    }
                    className="rounded border-gray-300"
                  />
                  <span className="text-sm text-gray-600">Không giới hạn</span>
                </label>
              </div>
            </div>
          )}
          {/* Validity Period */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Thời hạn thẻ
            </label>
            <div className="flex items-center space-x-4">
              <select
                defaultValue={formData?.valid_from}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    valid_from: Number(e.target.value),
                  })
                }
                className="px-3 py-2 border border-gray-200 rounded-md bg-white text-sm focus:border-[#4a90e2] focus:ring-1 focus:ring-[#4a90e2]"
              >
                <option value={0}>Từ ngày cấp thẻ</option>
                <option value={1}>Từ lần sử dụng đầu tiên</option>
              </select>
              <Input
                type="number"
                defaultValue={formData?.months || 0}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    months: Number(e.target.value),
                  })
                }
                className="w-20 bg-white border-gray-200 focus:border-[#4a90e2] focus:ring-[#4a90e2] no-spinner"
              />
              <span className="text-sm text-gray-600">tháng</span>
              <Input
                type="number"
                defaultValue={formData?.days || 0}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    days: Number(e.target.value),
                  })
                }
                className="w-20 bg-white border-gray-200 focus:border-[#4a90e2] focus:ring-[#4a90e2] no-spinner"
              />
              <span className="text-sm text-gray-600">ngày</span>
            </div>
            <p className="text-xs text-blue-500 mt-1">
              Thời hạn thẻ có thể thay đổi khi bán thẻ
            </p>
          </div>
          {/* Service Duration */}
          {formData.type === CardType.ByUsageCount && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Thời gian làm 1 lần dịch vụ
              </label>
              <div className="flex items-center space-x-2 max-w-sm">
                <Select
                  value={formData?.service_duration_per_use || ""}
                  onValueChange={(value) =>
                    setFormData({
                      ...formData,
                      service_duration_per_use: value,
                    })
                  }
                >
                  <SelectTrigger className="w-40 border border-gray-200 bg-white px-3 py-2 text-sm focus:border-[#4a90e2] focus:ring-1 focus:ring-[#4a90e2]">
                    <SelectValue placeholder="Chọn thời gian" />
                  </SelectTrigger>
                  <SelectContent>
                    {SERVICE_DURATION_OPTIONS.map((minutes) => (
                      <SelectItem key={minutes} value={String(minutes)}>
                        {minutes} phút
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
          {/* Commission Settings */}
          {formData.type !== CardType.Combo && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Tính hoa hồng nhân viên
              </label>
              <div className="flex items-center space-x-4">
                <NumberInput
                  value={formData?.unit_service_value || 0}
                  onChange={(value) =>
                    setFormData({
                      ...formData,
                      unit_service_value: value,
                    })
                  }
                  isMoney
                />
                <span className="text-sm text-gray-400">
                  (Giá trị 1 lần làm dịch vụ để tính hoa hồng nhân viên)
                </span>
              </div>
              <div className="mt-2 space-y-2">
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={
                      formData?.auto_calc_unit_value_from_price_and_usage ??
                      false
                    }
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        auto_calc_unit_value_from_price_and_usage:
                          e.target.checked,
                      })
                    }
                    className="rounded border-gray-300"
                  />
                  <span className="text-sm text-gray-600">
                    Tự động tính giá trị 1 lần làm dịch vụ theo giá bán thẻ và
                    số lần sử dụng
                  </span>
                </label>
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={
                      formData?.reduce_commission_proportionally_when_discounted ??
                      false
                    }
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        reduce_commission_proportionally_when_discounted:
                          e.target.checked,
                      })
                    }
                    className="rounded border-gray-300"
                  />
                  <span className="text-sm text-gray-600">
                    Tự động giảm hoa hồng theo tỉ lệ giảm giá khi bán thẻ
                  </span>
                </label>
              </div>
            </div>
          )}
          {/* Services Table */}
          {formData?.type === 2 && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-medium text-gray-700">
                    Quyền lợi trong combo
                  </h3>
                  <p className="text-xs text-gray-500 mt-1">
                    Bạn có thể trộn dịch vụ, sản phẩm và thẻ dịch vụ trong cùng một combo.
                  </p>
                </div>
              </div>
              <div className="border border-gray-200 rounded-lg overflow-hidden">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="text-left p-3 text-sm font-medium text-gray-700">
                        Hạng mục
                      </th>
                      <th className="text-left p-3 text-sm font-medium text-gray-700">
                        Loại
                      </th>
                      <th className="text-center p-3 text-sm font-medium text-gray-700">
                        Số lượng
                      </th>
                      <th className="text-right p-3 text-sm font-medium text-gray-700">
                        Đơn giá
                      </th>
                      <th className="text-right p-3 text-sm font-medium text-gray-700">
                        Thành tiền
                      </th>
                      <th className="text-left p-3 text-sm font-medium text-gray-700">
                        Ghi chú
                      </th>
                      <th className="text-center p-3 text-sm font-medium text-gray-700">
                        Thao tác
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {formData?.combo_items?.map((service, index) => (
                      <tr key={getComboItemKey(service)} className="border-t border-gray-200">
                        <td className="p-3 text-sm">
                          {getComboItemName(service)}
                        </td>
                        <td className="p-3 text-sm">
                          <span className="inline-flex rounded-full bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700">
                            {getComboItemTypeLabel(service)}
                          </span>
                        </td>
                        <td className="p-3 text-sm text-center">
                          <Input
                            type="number"
                            min={0}
                            value={service.quantity ?? 0}
                            onChange={(event) => {
                              const nextQuantity = Number(
                                event.target.value || 0
                              );
                              handleUpdateComboService(index, {
                                quantity: nextQuantity,
                              });
                            }}
                            className="w-20 mx-auto text-center bg-white border-gray-200 focus:border-[#4a90e2] focus:ring-[#4a90e2]"
                          />
                        </td>
                        <td className="p-3 text-sm text-right">
                          <div className="flex justify-end">
                            <NumberInput
                              value={service.unit_price || 0}
                              className="w-32 text-right"
                              onChange={(value) =>
                                handleUpdateComboService(index, {
                                  unit_price: value,
                                })
                              }
                              isMoney
                            />
                          </div>
                        </td>
                        <td className="p-3 text-sm text-right whitespace-nowrap">
                          <span className="font-medium text-gray-900">
                            {formatCurrencyVND(getComboServiceTotal(service))}
                          </span>
                        </td>
                        <td className="p-3 text-sm">
                          {service.note || (
                            <span className="text-gray-400">Không có ghi chú</span>
                          )}
                        </td>
                        <td className="p-3 text-sm text-center">
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            onClick={() => handleRemoveService(index)}
                            className="text-red-600 hover:bg-red-600 hover:text-white "
                          >
                            Xoá
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="border-t border-gray-200">
                    <tr>
                      <td colSpan={7} className="p-3 text-center">
                        <button
                          type="button"
                          onClick={() => setShowServiceModal(true)}
                          className="inline-flex items-center px-3 py-2 cursor-pointer underline rounded-md text-sm font-medium text-blue-700 bg-white hover:bg-blue-100"
                        >
                          <PlusIcon className="w-4 h-4 mr-1" />
                          Chọn hạng mục
                        </button>
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-4 border-t border-gray-200 bg-gray-50">
          <div className="text-sm text-gray-600">Hiển thị 0 trên 10</div>
          <div className="flex space-x-2">
            <Button
              onClick={handleCancel}
              className="bg-gradient-to-r from-[#dc2626] to-[#b91c1c] text-white hover:from-[#b91c1c] to-[#991b1b] px-6"
            >
              Đóng
            </Button>
            <Button
              onClick={handleSave}
              className="bg-gradient-to-r from-[#4a90e2] to-[#3f7bc0] text-white hover:from-[#3f7bc0] to-[#2563eb] px-6"
            >
              Lưu thông tin
            </Button>
          </div>
        </div>

        {showServiceModal && (
          <SelectServiceCardsModal
            onClose={() => setShowServiceModal(false)}
            onSelect={(services: IServiceCombo[]) => {
              setFormData((prev) => ({
                ...prev,
                combo_items: services,
              }));
              setShowServiceModal(false);
            }}
            selectedCards={formData?.combo_items || []}
          />
        )}
      </div>
    </div>
  );
}

export default CreateServiceCardModal;
