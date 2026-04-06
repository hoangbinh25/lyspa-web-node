import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import React from "react";

import { Label } from "@/components/ui/label";
import { EmployeeStatus } from "@/lib/types/enum";

const statusColorMap = {
  [EmployeeStatus.Working]: {
    border: "border-green-500",
    bg: "bg-gradient-to-r from-green-50 to-emerald-50",
    radio: "border-green-500 text-green-500",
  },
  [EmployeeStatus.Resigned]: {
    border: "border-slate-400",
    bg: "bg-gradient-to-r from-slate-50 to-slate-100",
    radio: "border-slate-500 text-slate-500",
  },
};

const employeeStatusOptions: {
  value: EmployeeStatus.Working | EmployeeStatus.Resigned;
  label: string;
}[] = [
  { value: EmployeeStatus.Working, label: "Đang làm việc" },
  { value: EmployeeStatus.Resigned, label: "Đã nghỉ" },
];

interface Props {
  statusFilter: EmployeeStatus | null;
  onSelectStatus: (status: EmployeeStatus) => void;
}

export const EmployeeStatusFilter: React.FC<Props> = ({
  statusFilter,
  onSelectStatus,
}) => {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 mb-2">
        <Label className="text-sm font-bold text-slate-800">
          Trạng thái nhân viên
        </Label>
      </div>

      <RadioGroup
        value={statusFilter?.toString() || ""}
        onValueChange={(value) => onSelectStatus(Number(value))}
        className="space-y-1.5"
      >
        {employeeStatusOptions.map((item) => {
          const isSelected = statusFilter === item.value;
          const colors = statusColorMap[item.value];

          return (
            <div
              key={item.value}
              className={`flex items-center justify-between p-2.5 rounded-lg border-2 transition-all cursor-pointer ${
                isSelected
                  ? `${colors.border} ${colors.bg} shadow-sm`
                  : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
              }`}
              onClick={() => onSelectStatus(item.value)}
            >
              <div className="flex items-center gap-2">
                <RadioGroupItem
                  value={item.value.toString()}
                  id={`status-${item.value}`}
                  className={`h-4 w-4 ${colors.radio}`}
                />
                <Label
                  htmlFor={`status-${item.value}`}
                  className="cursor-pointer font-medium text-slate-700 text-xs"
                >
                  {item.label}
                </Label>
              </div>
            </div>
          );
        })}
      </RadioGroup>
    </div>
  );
};
