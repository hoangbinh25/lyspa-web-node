"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ICommissionGroupResponse,
  IEmployeeCommission,
  UnitOfCommission,
} from "@/lib/api/employee-commission";
import {
  useCreateCommissionGroup,
  useUpdateEmployeeCommission,
  useUpdateGroupCommission,
} from "@/queries/employee-commission";
import {
  DollarSign,
  HandPlatter,
  MessageCircleHeart,
  User,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CommissionInput } from "./commission-input";

interface GroupCommissionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  group?: ICommissionGroupResponse;
  employee?: IEmployeeCommission;
}

interface ICommissionSettings {
  consulting_commission: number;
  consulting_commission_type: UnitOfCommission;
  sales_commission: number;
  sales_commission_type: UnitOfCommission;
  service_commission: number;
  service_commission_type: UnitOfCommission;
  referral_commission: number;
  referral_commission_type: UnitOfCommission;
}

export function GroupCommissionModal({
  open,
  onOpenChange,
  group,
  employee,
}: GroupCommissionModalProps) {
  const [commissions, setCommissions] = useState<ICommissionSettings>({
    consulting_commission: 0,
    consulting_commission_type: UnitOfCommission.PERCENT,
    sales_commission: 0,
    sales_commission_type: UnitOfCommission.PERCENT,
    service_commission: 0,
    service_commission_type: UnitOfCommission.PERCENT,
    referral_commission: 0,
    referral_commission_type: UnitOfCommission.PERCENT,
  });

  const { mutate: updateEmployeeCommission } = useUpdateEmployeeCommission();
  const { mutate: createCommissionGroup } = useCreateCommissionGroup();
  const { mutate: updateGroupCommission } = useUpdateGroupCommission();

  useEffect(() => {
    if (employee && employee.commission_settings) {
      setCommissions({
        consulting_commission:
          employee.commission_settings.consulting_commission ?? 0,
        consulting_commission_type:
          employee.commission_settings.consulting_commission_type ??
          UnitOfCommission.PERCENT,
        sales_commission: employee.commission_settings.sales_commission ?? 0,
        sales_commission_type:
          employee.commission_settings.sales_commission_type ??
          UnitOfCommission.PERCENT,
        service_commission:
          employee.commission_settings.service_commission ?? 0,
        service_commission_type:
          employee.commission_settings.service_commission_type ??
          UnitOfCommission.PERCENT,
        referral_commission:
          employee.commission_settings.referral_commission ?? 0,
        referral_commission_type:
          employee.commission_settings.referral_commission_type ??
          UnitOfCommission.PERCENT,
      });
    }
    //  else if (group) {
    //   const commissionSettings = group.employees.map((emp) => ({
    //     consulting: emp.commission_settings.consulting_commission,
    //     sales: emp.commission_settings.sales_commission,
    //     service: emp.commission_settings.service_commission,
    //     referral: emp.commission_settings.referral_commission,
    //   }));
    //   setCommissions(commissionSettings);
    // }
    else {
      setCommissions({
        consulting_commission: 0,
        consulting_commission_type: UnitOfCommission.PERCENT,
        sales_commission: 0,
        sales_commission_type: UnitOfCommission.PERCENT,
        service_commission: 0,
        service_commission_type: UnitOfCommission.PERCENT,
        referral_commission: 0,
        referral_commission_type: UnitOfCommission.PERCENT,
      });
    }
  }, [group, employee, open]);

  const handleSave = () => {
    const validateCommission = (value: number, unit: UnitOfCommission) => {
      if (unit === UnitOfCommission.PERCENT) {
        return value >= 0 && value <= 100;
      }
      return value >= 0;
    };

    const hasInvalidValues = Object.entries(commissions).some(
      ([key, config]) => !validateCommission(config, commissions[key + "_type"])
    );

    if (hasInvalidValues) {
      alert(
        "Giá trị hoa hồng không hợp lệ. Phần trăm phải từ 0-100%, tiền mặt phải >= 0"
      );
      return;
    }

    const isUnconfiguredGroup = !group?.id || group.id <= 0;

    if (employee && group && isUnconfiguredGroup) {
      createCommissionGroup(
        {
          ...commissions,
          name:
            group.name ||
            group.service_name ||
            group.product_name ||
            "Nhóm hoa hồng",
          description: group.description || "",
          target_type: group.target_type,
          service_id: group.service_id,
          product_id: group.product_id,
          employee_ids: [employee.employee_id],
        },
        {
          onSuccess: () => {
            onOpenChange(false);
            toast.success(
              `Đã tạo cấu hình hoa hồng cho ${employee.employee_name}`
            );
          },
          onError: () => {
            toast.error(
              `Tạo cấu hình hoa hồng thất bại cho ${employee.employee_name}`
            );
          },
        }
      );
    } else if (employee && group) {
      updateEmployeeCommission(
        {
          ...commissions,
          employeeId: employee?.employee_id,
          groupId: group?.id,
        },
        {
          onSuccess: () => {
            onOpenChange(false);
            toast.success(
              `Cập nhật hoa hồng thành công cho ${employee?.employee_name}`
            );
          },
          onError: () => {
            toast.error(
              `Cập nhật hoa hồng thất bại cho ${employee?.employee_name}`
            );
          },
        }
      );
    } else if (group) {
      updateGroupCommission(
        {
          ...commissions,
          groupId: group?.id,
        },
        {
          onSuccess: () => {
            onOpenChange(false);
            toast.success(
              `Cập nhật hoa hồng thành công cho nhóm ${group?.name}`
            );
          },
          onError: () => {
            toast.error(`Cập nhật hoa hồng thất bại cho nhóm ${group?.name}`);
          },
        }
      );
    }
  };

  const isIndividual = !!employee;
  const title = isIndividual ? "Chỉnh sửa hoa hồng" : "Cài đặt cho cả nhóm";
  const description = isIndividual
    ? "Thiết lập tỉ lệ hoa hồng cho nhân viên này."
    : "Thiết lập tỉ lệ hoa hồng cho các thành viên trong nhóm.";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[min(92vw,720px)] !max-w-[min(92vw,720px)] gap-0 overflow-hidden p-0">
        <DialogHeader className="shrink-0 border-b px-4 py-3.5">
          <div className="flex items-center space-x-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 shadow-lg">
              {isIndividual ? (
                <User className="h-5.5 w-5.5 text-white" />
              ) : (
                <Users className="h-5.5 w-5.5 text-white" />
              )}
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-[22px] font-bold leading-none text-slate-900">
                {title}
              </DialogTitle>
              <p className="mt-1 text-[13px] text-slate-600">{description}</p>
            </div>
          </div>
        </DialogHeader>

        <div className="max-h-[calc(88vh-132px)] overflow-y-auto px-4 py-3">
          {isIndividual && employee && (
            <div className="rounded-xl border border-cyan-200 bg-gradient-to-r from-cyan-50 to-blue-50 p-2.5">
              <div className="flex items-center space-x-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-cyan-600 text-sm font-bold text-white">
                  {employee.employee_name.substring(0, 2)}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-base font-bold text-slate-900">
                    {employee.employee_name}
                  </p>
                  <p className="text-[13px] text-slate-600">{employee.code}</p>
                </div>
              </div>
            </div>
          )}

          {!isIndividual && group && (
            <div className="rounded-xl border border-cyan-200 bg-gradient-to-r from-cyan-50 to-blue-50 p-2.5">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-base font-bold text-slate-900">
                    {group.name}
                  </p>
                  <p className="mt-0.5 text-[13px] text-slate-600">
                    {group.employees.length} nhân viên sẽ được cập nhật
                  </p>
                </div>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-cyan-600 text-base font-bold text-white">
                  {group.employees.length}
                </div>
              </div>
            </div>
          )}

          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            <CommissionInput
              label="Hoa hồng tư vấn"
              icon={MessageCircleHeart}
              value={commissions.consulting_commission}
              onChange={(val) =>
                setCommissions({
                  ...commissions,
                  consulting_commission: val,
                })
              }
              unit={commissions.consulting_commission_type}
              onUnitChange={(unit) =>
                setCommissions({
                  ...commissions,
                  consulting_commission_type: unit,
                })
              }
            />

            <CommissionInput
              label="Hoa hồng bán hàng"
              icon={DollarSign}
              value={commissions.sales_commission}
              onChange={(val) =>
                setCommissions({
                  ...commissions,
                  sales_commission: val,
                })
              }
              unit={commissions.sales_commission_type}
              onUnitChange={(unit) =>
                setCommissions({
                  ...commissions,
                  sales_commission_type: unit,
                })
              }
            />

            <CommissionInput
              label="Hoa hồng làm dịch vụ"
              icon={HandPlatter}
              value={commissions.service_commission}
              onChange={(val) =>
                setCommissions({
                  ...commissions,
                  service_commission: val,
                })
              }
              unit={commissions.service_commission_type}
              onUnitChange={(unit) =>
                setCommissions({
                  ...commissions,
                  service_commission_type: unit,
                })
              }
            />

            <CommissionInput
              label="Hoa hồng giới thiệu khách"
              icon={Users}
              value={commissions.referral_commission}
              onChange={(val) =>
                setCommissions({
                  ...commissions,
                  referral_commission: val,
                })
              }
              unit={commissions.referral_commission_type}
              onUnitChange={(unit) =>
                setCommissions({
                  ...commissions,
                  referral_commission_type: unit,
                })
              }
            />
          </div>
        </div>

        <div className="flex shrink-0 justify-end gap-2.5 border-t border-slate-200 px-4 py-3">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="h-9 px-4"
          >
            Hủy
          </Button>
          <Button
            onClick={handleSave}
            className="h-9 px-4 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700"
          >
            Lưu thay đổi
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
