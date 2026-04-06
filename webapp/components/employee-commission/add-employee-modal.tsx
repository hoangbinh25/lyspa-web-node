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
import { IEmployeeSearchParams } from "@/lib/api/employee";
import {
  ICommissionGroupResponse,
  IGroupInfo,
} from "@/lib/api/employee-commission";
import { CommissionTargetType } from "@/lib/types/enum";
import { useGetListEmployee } from "@/queries/employee";
import { useUpdateGroupInfo } from "@/queries/employee-commission";
import { Search, UserPlus, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

interface AvailableEmployee {
  id: string;
  name: string;
  phone: string;
  role: string;
  email: string;
}

interface AddEmployeeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groupName?: string;
  commissionGroup?: ICommissionGroupResponse;
}

export function AddEmployeeModal({
  open,
  onOpenChange,
  commissionGroup,
}: AddEmployeeModalProps) {
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [selectAllPages, setSelectAllPages] = useState(false);
  const [selectCurrentPage, setSelectCurrentPage] = useState(false);
  const [employeeSearch, setEmployeeSearch] = useState<IEmployeeSearchParams>(
    {}
  );

  const { data: employeesData } = useGetListEmployee(employeeSearch);
  const employees = employeesData?.pages.flatMap((page) => page.items) || [];

  const { mutate: updateGroupInfo } = useUpdateGroupInfo();

  useEffect(() => {
    if (commissionGroup) {
      setSelectedIds(
        new Set(commissionGroup.employees.map((emp) => emp.employee_id))
      );
    }
  }, [commissionGroup]);

  const handleToggleEmployee = (id: number) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
    setSelectAllPages(false);
    setSelectCurrentPage(false);
  };

  const handleSelectAllPages = (checked: boolean) => {
    setSelectAllPages(checked);
    // if (checked) {
    //   setSelectedIds(new Set(availableEmployees.map((emp) => emp.id)));
    //   setSelectCurrentPage(true);
    // } else {
    //   setSelectedIds(new Set());
    //   setSelectCurrentPage(false);
    // }
  };

  const handleSelectCurrentPage = (checked: boolean) => {
    setSelectCurrentPage(checked);
    // if (checked) {
    //   setSelectedIds(new Set(filteredEmployees.map((emp) => emp.id)));
    // } else {
    //   setSelectedIds(new Set());
    // }
    // setSelectAllPages(false);
  };

  const handleAdd = () => {
    // const selected = availableEmployees.filter((emp) =>
    //   selectedIds.has(emp.id)
    // );
    // onAdd(selected);
    // setSelectedIds(new Set());
    // setSearchQuery("");
    // setSelectAllPages(false);
    // setSelectCurrentPage(false);
    // onOpenChange(false);
    const body: IGroupInfo = {
      id: commissionGroup?.id || 0,
      employee_ids: Array.from(selectedIds),
      name: commissionGroup?.name || "",
      description: commissionGroup?.description || "",
      target_type: commissionGroup?.target_type || CommissionTargetType.Service,
      service_id: commissionGroup?.service_id || undefined,
      product_id: commissionGroup?.product_id || undefined,
    };
    updateGroupInfo(body, {
      onSuccess: () => {
        onOpenChange(false);
        toast.success("Thêm nhân viên thành công");
      },
      onError: () => {
        toast.error("Thêm nhân viên thất bại");
      },
    });
  };

  const handleClose = () => {
    setSelectedIds(new Set());
    setSelectAllPages(false);
    setSelectCurrentPage(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent showCloseButton={false} className="min-w-[60vw] max-w-6xl p-0 gap-0 max-h-[85vh] flex flex-col">
        <DialogHeader className="px-6 py-5 border-b border-slate-200 bg-gradient-to-r from-cyan-50 to-blue-50 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center">
                <UserPlus className="w-5 h-5 text-white" />
              </div>
              <div>
                <DialogTitle className="text-xl font-bold text-slate-900">
                  Chọn nhân viên
                </DialogTitle>
                {commissionGroup && (
                  <p className="text-sm text-slate-600 mt-0.5">
                    Thêm vào {commissionGroup.name}
                  </p>
                )}
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClose}
              className="h-9 w-9 p-0 hover:bg-white/50"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>
        </DialogHeader>

        <div className="px-6 py-4 space-y-4 border-b border-slate-200 flex-shrink-0">
          <div className="flex items-center justify-between gap-4">
            {/* Selection Options */}
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <Checkbox
                  id="select-all-pages"
                  checked={selectAllPages}
                  onCheckedChange={handleSelectAllPages}
                  className="border-slate-300"
                />
                <label
                  htmlFor="select-all-pages"
                  className="text-sm text-slate-700 cursor-pointer select-none"
                >
                  Chọn tất cả các trang
                </label>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  id="select-current-page"
                  checked={selectCurrentPage}
                  onCheckedChange={handleSelectCurrentPage}
                  className="border-slate-300"
                />
                <label
                  htmlFor="select-current-page"
                  className="text-sm text-slate-700 cursor-pointer select-none"
                >
                  Chọn trang hiện tại
                </label>
              </div>
            </div>

            {/* Search */}
            <div className="relative w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Tìm kiếm nhân viên..."
                value={employeeSearch.text_search}
                onChange={(e) =>
                  setEmployeeSearch({
                    ...employeeSearch,
                    text_search: e.target.value,
                  })
                }
                className="pl-9 h-10"
              />
            </div>
          </div>

          {/* Selected Count Banner */}
          <div className="bg-gradient-to-r from-orange-500 to-orange-600 text-white px-5 py-3 rounded-lg shadow-sm">
            <p className="text-sm font-medium">
              Bạn đang chọn{" "}
              <span className="font-bold">{selectedIds.size}</span> nhân viên.
            </p>
          </div>
        </div>

        <div className="flex-1 overflow-hidden px-6 py-4">
          <div className="border border-slate-200 rounded-lg overflow-hidden h-full flex flex-col">
            {/* Table Header */}
            <div className="bg-slate-50 border-b border-slate-200 flex-shrink-0">
              <div className="flex items-center">
                <div className="w-12 px-4 py-3"></div>
                <div className="flex-1 px-4 py-3">
                  <span className="text-xs font-semibold text-slate-700 uppercase tracking-wide">
                    Tên nhân viên
                  </span>
                </div>
                <div className="w-36 px-4 py-3">
                  <span className="text-xs font-semibold text-slate-700 uppercase tracking-wide">
                    Số điện thoại
                  </span>
                </div>
                <div className="w-32 px-4 py-3">
                  <span className="text-xs font-semibold text-slate-700 uppercase tracking-wide">
                    Chức vụ
                  </span>
                </div>
                <div className="w-56 px-4 py-3">
                  <span className="text-xs font-semibold text-slate-700 uppercase tracking-wide">
                    Email
                  </span>
                </div>
              </div>
            </div>

            {/* Table Body */}
            <div className="flex-1 overflow-y-auto">
              {employees.length > 0 ? (
                employees.map((employee) => (
                  <div
                    key={employee.id}
                    onClick={() => handleToggleEmployee(employee.id)}
                    className="flex items-center border-b border-slate-100 hover:bg-cyan-50/50 cursor-pointer transition-colors"
                  >
                    <div className="w-12 px-4 py-3.5">
                      <Checkbox
                        checked={selectedIds.has(employee.id)}
                        onCheckedChange={() =>
                          handleToggleEmployee(employee.id)
                        }
                        className="border-slate-300"
                        onClick={(e) => e.stopPropagation()}
                      />
                    </div>
                    <div className="flex-1 px-4 py-3.5">
                      <span className="text-sm font-medium text-slate-900">
                        {employee.full_name}
                      </span>
                    </div>
                    <div className="w-36 px-4 py-3.5">
                      <span className="text-sm text-slate-600">
                        {employee.phone_number}
                      </span>
                    </div>
                    <div className="w-32 px-4 py-3.5">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                        {employee.position_name}
                      </span>
                    </div>
                    <div className="w-56 px-4 py-3.5">
                      <span className="text-sm text-slate-600">
                        {employee.email}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="flex items-center justify-center h-full py-12">
                  <div className="text-center">
                    <Search className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                    <p className="text-sm text-slate-500">
                      Không tìm thấy nhân viên nào
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-between bg-slate-50 flex-shrink-0">
          <p className="text-sm text-slate-600">
            {selectedIds.size > 0 ? (
              <>
                Đã chọn{" "}
                <span className="font-semibold text-slate-900">
                  {selectedIds.size}
                </span>{" "}
                nhân viên
              </>
            ) : (
              "Chưa chọn nhân viên nào"
            )}
          </p>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              onClick={handleClose}
              className="h-10 px-6 bg-transparent"
            >
              Hủy
            </Button>
            <Button
              onClick={handleAdd}
              disabled={selectedIds.size === 0}
              className="h-10 px-6 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white shadow-sm"
            >
              <UserPlus className="w-4 h-4 mr-2" />
              Thêm {selectedIds.size > 0 && `(${selectedIds.size})`}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
