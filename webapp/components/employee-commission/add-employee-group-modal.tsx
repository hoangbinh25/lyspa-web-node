"use client";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { IEmployeeSearchParams } from "@/lib/api/employee";
import {
  type ICommissionGroupRequest,
  UnitOfCommission,
} from "@/lib/api/employee-commission";
import type { IProductListItem } from "@/lib/api/product";
import type { IServiceListItem } from "@/lib/api/service";
import { CommissionTargetType } from "@/lib/types/enum";
import { queryClient } from "@/queries";
import { useGetListEmployee } from "@/queries/employee";
import { useCreateCommissionGroup } from "@/queries/employee-commission";
import {
  DollarSign,
  Package,
  Percent,
  Search,
  Users,
  Wrench,
} from "lucide-react";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { NumberInput } from "../ui/number-input";

interface AddEmployeeGroupModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  service?: IServiceListItem;
  product?: IProductListItem;
  target: CommissionTargetType;
}

export function AddEmployeeGroupModal({
  open,
  onOpenChange,
  service,
  product,
  target,
}: AddEmployeeGroupModalProps) {
  // Basic info
  const [groupName, setGroupName] = useState("");
  const [description, setDescription] = useState("");

  // Commission values
  const [commissions, setCommissions] = useState({
    consulting: 0,
    sales: 0,
    service: 0,
    referral: 0,
  });

  // Commission units
  const [units, setUnits] = useState({
    consulting: UnitOfCommission.PERCENT,
    sales: UnitOfCommission.PERCENT,
    service: UnitOfCommission.PERCENT,
    referral: UnitOfCommission.PERCENT,
  });

  // Employee selection
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<Set<number>>(
    new Set()
  );
  const [employeeSearch, setEmployeeSearch] = useState<IEmployeeSearchParams>(
    {}
  );

  const { mutate: createCommissionGroup } = useCreateCommissionGroup();

  const { data: employeesData } = useGetListEmployee(employeeSearch);
  const employees = employeesData?.pages.flatMap((page) => page.items) || [];

  const handleSave = () => {
    if (!groupName.trim()) return;

    const requestData: ICommissionGroupRequest = {
      name: groupName.trim(),
      description: description.trim(),
      target_type: target,
      service_id:
        target === CommissionTargetType.Service ? service?.id : undefined,
      product_id:
        target === CommissionTargetType.Product ? product?.id : undefined,
      employee_ids: Array.from(selectedEmployeeIds),
      consulting_commission: commissions.consulting,
      consulting_commission_type: units.consulting,
      sales_commission: commissions.sales,
      sales_commission_type: units.sales,
      service_commission: commissions.service,
      service_commission_type: units.service,
      referral_commission: commissions.referral,
      referral_commission_type: units.referral,
    };

    createCommissionGroup(requestData, {
      onSuccess: () => {
        handleReset();
        onOpenChange(false);
        toast.success("Thêm nhóm nhân viên thành công");
        queryClient.invalidateQueries({
          queryKey: ["commission-group"],
        });
      },
      onError: (err) => {
        toast.error("Thêm nhóm nhân viên thất bại", {
          description: err.message,
        });
      },
    });
  };

  const handleReset = () => {
    setGroupName("");
    setDescription("");
    setCommissions({ consulting: 0, sales: 0, service: 0, referral: 0 });
    setUnits({
      consulting: UnitOfCommission.PERCENT,
      sales: UnitOfCommission.PERCENT,
      service: UnitOfCommission.PERCENT,
      referral: UnitOfCommission.PERCENT,
    });
    setSelectedEmployeeIds(new Set());
    setEmployeeSearch({});
  };

  const handleCancel = () => {
    handleReset();
    onOpenChange(false);
  };

  const toggleEmployee = (id: number) => {
    const newSet = new Set(selectedEmployeeIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedEmployeeIds(newSet);
  };

  const CommissionInput = useCallback(
    ({
      label,
      icon: Icon,
      value,
      onChange,
      unit,
      onUnitChange,
    }: {
      label: string;
      icon: any;
      value: number;
      onChange: (value: number) => void;
      unit: UnitOfCommission;
      onUnitChange: (unit: UnitOfCommission) => void;
    }) => (
      <div className="space-y-1.5">
        <Label className="text-xs font-medium text-slate-700 flex items-center gap-1.5">
          <Icon className="w-3.5 h-3.5 text-slate-500" />
          {label}
        </Label>
        <div className="flex items-center gap-1.5">
          <NumberInput
            min={0}
            isMoney={unit === UnitOfCommission.VND}
            maxDecimal={unit === UnitOfCommission.PERCENT ? 2 : 0}
            value={value}
            onChange={onChange}
            className="h-9 text-sm"
          />
          <div className="flex shrink-0 rounded-md border border-slate-200 overflow-hidden">
            <button
              type="button"
              onClick={() => onUnitChange(UnitOfCommission.PERCENT)}
              className={`px-2 py-1.5 text-sm font-medium transition-colors ${
                unit === UnitOfCommission.PERCENT
                  ? "bg-blue-500 text-white"
                  : "bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Percent className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onUnitChange(UnitOfCommission.VND)}
              className={`px-2 py-1.5 text-sm font-medium transition-colors border-l border-slate-200 ${
                unit === UnitOfCommission.VND
                  ? "bg-green-500 text-white"
                  : "bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <DollarSign className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    ),
    []
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="min-w-6xl h-[85vh] p-0 gap-0 flex flex-col">
        <DialogHeader className="px-6 py-4 border-b border-slate-200 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center">
              <Users className="w-5 h-5 text-white" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold text-slate-900">
                Thêm nhóm nhân viên
              </DialogTitle>
              <p className="text-xs text-slate-600 mt-0.5">
                Tạo nhóm mới và cấu hình hoa hồng
              </p>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto scrollbar-thin px-6 py-4">
          <div className="grid grid-cols-[1fr_1fr] gap-6">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label
                  htmlFor="groupName"
                  className="text-sm font-medium text-slate-700"
                >
                  Tên nhóm <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="groupName"
                  placeholder="Ví dụ: NHÓM THỢ LOẠI 1"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  className="h-9 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="description"
                  className="text-sm font-medium text-slate-700"
                >
                  Mô tả
                </Label>
                <Textarea
                  id="description"
                  placeholder="Mô tả về nhóm nhân viên..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="h-20 resize-none text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-sm font-medium text-slate-700">
                  Áp dụng cho
                </Label>
                <Input
                  className="h-9 text-sm border-slate-200"
                  value={
                    CommissionTargetType.Service === target
                      ? "Nhóm Dịch vụ"
                      : "Nhóm Sản phẩm"
                  }
                  readOnly
                />
              </div>

              {target === CommissionTargetType.Service && (
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-slate-700 flex items-center gap-2">
                    <Wrench className="w-4 h-4" />
                    Tên dịch vụ
                  </Label>
                  <Input
                    className="h-9 text-sm text-slate-900 border-slate-200"
                    value={service?.name}
                    readOnly
                  />
                </div>
              )}

              {target === CommissionTargetType.Product && (
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-slate-700 flex items-center gap-2">
                    <Package className="w-4 h-4" />
                    Tên sản phẩm
                  </Label>
                  <Input
                    className="h-9 text-sm text-slate-900 border-slate-200"
                    value={product?.product_name}
                    readOnly
                  />
                </div>
              )}

              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-2 pb-1.5 border-b border-slate-200">
                  <div className="w-1 h-4 bg-gradient-to-b from-cyan-500 to-blue-600 rounded-full" />
                  <h3 className="text-sm font-semibold text-slate-900">
                    Cấu hình hoa hồng
                  </h3>
                </div>

                <div className="space-y-3">
                  <CommissionInput
                    label="HH Tư vấn"
                    icon={Users}
                    value={commissions.consulting}
                    onChange={(value) =>
                      setCommissions({ ...commissions, consulting: value })
                    }
                    unit={units.consulting}
                    onUnitChange={(unit) =>
                      setUnits({ ...units, consulting: unit })
                    }
                  />
                  <CommissionInput
                    label="HH Bán hàng"
                    icon={Package}
                    value={commissions.sales}
                    onChange={(value) =>
                      setCommissions({ ...commissions, sales: value })
                    }
                    unit={units.sales}
                    onUnitChange={(unit) => setUnits({ ...units, sales: unit })}
                  />
                  <CommissionInput
                    label="HH Dịch vụ"
                    icon={Wrench}
                    value={commissions.service}
                    onChange={(value) =>
                      setCommissions({ ...commissions, service: value })
                    }
                    unit={units.service}
                    onUnitChange={(unit) =>
                      setUnits({ ...units, service: unit })
                    }
                  />
                  <CommissionInput
                    label="HH Giới thiệu"
                    icon={Users}
                    value={commissions.referral}
                    onChange={(value) =>
                      setCommissions({ ...commissions, referral: value })
                    }
                    unit={units.referral}
                    onUnitChange={(unit) =>
                      setUnits({ ...units, referral: unit })
                    }
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3 flex flex-col h-full">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-1 h-4 bg-gradient-to-b from-orange-500 to-orange-600 rounded-full" />
                  <h3 className="text-sm font-semibold text-slate-900">
                    Chọn nhân viên
                  </h3>
                  <span className="text-xs text-slate-500">
                    ({selectedEmployeeIds.size} đã chọn)
                  </span>
                </div>
                <div className="relative w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <Input
                    placeholder="Tìm nhân viên..."
                    value={employeeSearch.text_search}
                    onChange={(e) =>
                      setEmployeeSearch({
                        ...employeeSearch,
                        text_search: e.target.value,
                      })
                    }
                    className="h-9 pl-9 text-sm"
                  />
                </div>
              </div>

              <div className="border border-slate-200 rounded-lg overflow-hidden flex-1">
                <div className="overflow-y-auto h-full">
                  {employees?.length > 0 ? (
                    employees?.map((employee) => (
                      <div
                        key={employee.id}
                        onClick={() => toggleEmployee(employee.id)}
                        className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 cursor-pointer border-b border-slate-100 last:border-0 transition-colors"
                      >
                        <Checkbox
                          checked={selectedEmployeeIds.has(employee.id)}
                          onCheckedChange={() => toggleEmployee(employee.id)}
                          onClick={(e) => e.stopPropagation()}
                          className="w-4 h-4 border-orange-300"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-slate-900 truncate">
                            {employee.full_name} - {`#${employee.code ?? "NV"}`}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {employee.phone_number}
                          </p>
                        </div>
                        <span className="text-xs px-2.5 py-1 rounded-full bg-blue-100 text-blue-700 font-medium">
                          {employee.position_name}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="py-12 text-center">
                      <Search className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                      <p className="text-sm text-slate-500">
                        Không tìm thấy nhân viên
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="px-6 py-3 border-t border-slate-200 flex items-center justify-end gap-3 flex-shrink-0">
          <Button
            variant="outline"
            onClick={handleCancel}
            className="h-9 px-5 bg-transparent"
          >
            Hủy
          </Button>
          <Button
            onClick={handleSave}
            disabled={!groupName.trim()}
            className="h-9 px-5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700"
          >
            Thêm nhóm
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
