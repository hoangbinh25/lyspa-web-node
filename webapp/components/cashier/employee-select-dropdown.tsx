"use client";

import type React from "react";

import { useGetListEmployee } from "@/queries/employee";
import { EmployeeStatus } from "@/lib/types/enum";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { ChevronDown, Check } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface EmployeeSelectDropdownProps {
  value?: number;
  onSelect: (employeeId: number, employeeName: string) => void;
  placeholder?: string;
  className?: string;
  allowClear?: boolean;
  showFullName?: boolean;
}

export function EmployeeSelectDropdown({
  value,
  onSelect,
  placeholder = "Chọn",
  className = "",
  allowClear = true,
  showFullName = false,
}: EmployeeSelectDropdownProps) {
  const [open, setOpen] = useState(false);

  const { data: employeesData } = useGetListEmployee({
    employee_status: EmployeeStatus.Working,
    page_size: 20,
  });

  const employees = employeesData?.pages.flatMap((page) => page.items) || [];
  const selectedEmployee = employees.find((emp) => emp.id === value);

  const handleSelect = (employeeId: number, employeeName: string) => {
    onSelect(employeeId, employeeName);
    setOpen(false);
  };

  const handleClearSelection = () => {
    onSelect(0, "");
    setOpen(false);
  };

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          size="sm"
          className={`h-8 px-2.5 text-xs font-medium bg-blue-600 text-white hover:bg-blue-700 border-0 shadow-sm ${className}`}
        >
          {selectedEmployee ? (
            <div className="flex items-center gap-1 justify-between flex-1">
              <span
                className={
                  showFullName ? "whitespace-normal" : "truncate max-w-[120px]"
                }
              >
                {selectedEmployee.full_name}
              </span>
              <ChevronDown className="w-3 h-3 ml-0.5" />
            </div>
          ) : (
            <>
              {placeholder}
              <ChevronDown className="w-3 h-3 ml-0.5" />
            </>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-56 max-h-[280px] overflow-y-auto"
      >
        <div className="px-2.5 py-1.5 text-xs font-semibold text-gray-700 bg-gray-50">
          Chọn nhân viên
        </div>
        <DropdownMenuSeparator />
        {allowClear && (
          <>
            <DropdownMenuItem
              onClick={handleClearSelection}
              className="cursor-pointer text-gray-600 text-xs py-1.5"
            >
              Bỏ chọn
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        )}
        {employees.length > 0 ? (
          employees.map((employee) => (
            <DropdownMenuItem
              key={employee.id}
              onClick={() => handleSelect(employee.id, employee.full_name)}
              className="cursor-pointer py-2"
            >
              <div className="flex items-center gap-2 w-full">
                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center flex-shrink-0">
                  <span className="text-white text-[10px] font-semibold">
                    {employee.full_name.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-medium text-gray-900 truncate">
                    {employee.full_name}
                  </div>
                  <div className="text-[10px] text-gray-500 truncate">
                    {employee.position_name}
                  </div>
                </div>
              </div>
            </DropdownMenuItem>
          ))
        ) : (
          <div className="px-2.5 py-3 text-xs text-center text-gray-500">
            Không có nhân viên
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

interface MultiEmployeeSelectDropdownProps {
  values?: number[];
  onChange: (employeeIds: number[]) => void;
  onChangeDetailed?: (
    employeeIds: number[],
    employees: Array<{ id: number; full_name: string }>
  ) => void;
  placeholder?: string;
  className?: string;
  showFullName?: boolean;
}

export function MultiEmployeeSelectDropdown({
  values = [],
  onChange,
  onChangeDetailed,
  placeholder = "Chọn",
  className = "",
  showFullName = false,
}: MultiEmployeeSelectDropdownProps) {
  const [open, setOpen] = useState(false);

  const { data: employeesData } = useGetListEmployee({
    employee_status: EmployeeStatus.Working,
    page_size: 50, // Fetch more for multi select list
  });

  const employees = employeesData?.pages.flatMap((page) => page.items) || [];

  const handleToggle = (employeeId: number) => {
    const newValues = values.includes(employeeId)
      ? values.filter((id) => id !== employeeId)
      : [...values, employeeId];
    onChange(newValues);
    if (onChangeDetailed) {
      const nextEmployees = employees.filter((emp) =>
        newValues.includes(emp.id)
      );
      onChangeDetailed(newValues, nextEmployees);
    }
  };

  const selectedEmployees = employees.filter((emp) => values.includes(emp.id));

  const displayLabel =
    selectedEmployees.length > 0
      ? selectedEmployees.length === 1
        ? selectedEmployees[0].full_name
        : `${selectedEmployees.length} nhân viên`
      : placeholder;

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          size="sm"
          className={cn(
            "h-8 px-2.5 text-xs font-medium bg-white text-blue-600 hover:bg-blue-400 border-0 shadow-sm",
            className
          )}
        >
          <div className="flex items-center gap-1">
            <span
              className={
                showFullName
                  ? "whitespace-normal max-w-[140px]"
                  : "truncate max-w-[80px]"
              }
            >
              {displayLabel}
            </span>
            {values.length > 0 && (
              <div className="flex items-center justify-center w-4 h-4 bg-white/25 rounded-full text-[9px] font-bold">
                {values.length}
              </div>
            )}
            <ChevronDown className="w-3 h-3 ml-0.5" />
          </div>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-64 max-h-[300px] overflow-y-auto bg-white"
      >
        <div className="px-2.5 py-1.5 flex items-center justify-between bg-white sticky top-0 z-10 border-b">
          <span className="text-xs font-semibold text-gray-700">
            Chọn nhân viên ({values.length})
          </span>
          {values.length > 0 && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onChange([]);
                onChangeDetailed?.([], []);
                setOpen(false);
              }}
              className="cursor-pointer text-[10px] text-red-500 hover:text-red-600 font-medium py-1.5"
            >
              Bỏ chọn tất cả
            </button>
          )}
        </div>

        {employees.length > 0 ? (
          <div className="py-1">
            {employees.map((employee) => {
              const isSelected = values.includes(employee.id);
              return (
                <DropdownMenuItem
                  key={employee.id}
                  onClick={(e) => {
                    e.preventDefault();
                    handleToggle(employee.id);
                  }}
                  className="cursor-pointer focus:bg-gray-50 py-2"
                >
                  <div className="flex items-center gap-2 w-full">
                    <div
                      className={cn(
                        "w-4 h-4 rounded-sm flex items-center justify-center transition-colors border-blue-300 border",
                        isSelected ? "bg-blue-500" : "bg-gray-50"
                      )}
                    >
                      {isSelected && <Check className="w-3 h-3 text-white" />}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <div className="text-xs font-medium text-gray-900 truncate">
                          {employee.full_name}
                        </div>
                      </div>
                      <div className="text-[10px] text-gray-500 truncate">
                        {employee.position_name}
                      </div>
                    </div>
                  </div>
                </DropdownMenuItem>
              );
            })}
          </div>
        ) : (
          <div className="px-2.5 py-3 text-xs text-center text-gray-500">
            Không có nhân viên
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
