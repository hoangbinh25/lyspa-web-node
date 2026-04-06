"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  type ICommissionGroupResponse,
  type IEmployeeCommission,
  UnitOfCommission,
} from "@/lib/api/employee-commission";
import { CommissionTargetType } from "@/lib/types/enum";
import { getDateTime } from "@/lib/utils/time";
import {
  useDeleteCommissionGroup,
  useGetCommissionGroupByTargetType,
} from "@/queries/employee-commission";
import { useExportCommissionReport } from "@/queries/order";
import { useBranch } from "@/contexts/branch-context";
import { useGetProduct } from "@/queries/product";
import { useGetServiceDetail } from "@/queries/service";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@radix-ui/react-tooltip";
import {
  FileDown,
  MoreVertical,
  Search,
  Settings,
  SquarePen,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import React from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../ui/alert-dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { AddEmployeeGroupModal } from "./add-employee-group-modal";
import { AddEmployeeModal } from "./add-employee-modal";
import { AdvancedCommissionModal } from "./advanced-commission-modal";
import { GroupCommissionModal } from "./group-commission-modal";
import { QuickCommissionModal } from "./quick-commission-modal";
import { formatCurrencyVND } from "@/lib/utils/currency";

interface EmployeeCommissionContentProps {
  serviceId?: number;
  productId?: number;
  target: CommissionTargetType;
}

export const EmployeeCommissionContent = ({
  serviceId,
  productId,
  target,
}: EmployeeCommissionContentProps) => {
  const [searchEmployee, setSearchEmployee] = React.useState("");

  const [showQuickModal, setShowQuickModal] = React.useState(false);
  const [showAdvancedModal, setShowAdvancedModal] = React.useState(false);
  const [showGroupModal, setShowGroupModal] = React.useState(false);
  const [selectedCommissionGroup, setSelectedCommissionGroup] =
    React.useState<ICommissionGroupResponse | null>(null);
  const [selectedEmployee, setSelectedEmployee] =
    React.useState<IEmployeeCommission | null>(null);
  const [showAddEmployeeModal, setShowAddEmployeeModal] = React.useState(false);

  const [showDeleteDialog, setShowDeleteDialog] = React.useState(false);
  const [employeeToDelete, setEmployeeToDelete] = React.useState<{
    employeeId: number;
    groupId: number;
    name: string;
  } | null>(null);
  const [showAddGroupModal, setShowAddGroupModal] = React.useState(false);
  const [groupToDelete, setGroupToDelete] = React.useState<{
    id: number;
    name: string;
  } | null>(null);
  const [showDeleteGroupDialog, setShowDeleteGroupDialog] =
    React.useState(false);

  const { data: commissionData, isLoading } = useGetCommissionGroupByTargetType(
    {
      target_type: target,
      target_id:
        target === CommissionTargetType.Service ? serviceId : productId,
    }
  );

  const { data: serviceData } = useGetServiceDetail(serviceId || 0);
  const { data: productData } = useGetProduct(productId || 0);
  const { selectedBranchId } = useBranch();
  const { mutate: exportCommission, isPending: isExportingCommission } = useExportCommissionReport();

  const deleteGroupMutation = useDeleteCommissionGroup();

  const handleExportExcel = () => {
    exportCommission(
      {
        branch_id: selectedBranchId ?? undefined,
        format: "excel",
      },
      {
        onSuccess: (data) => {
          const url = data.file_url || data.url;
          if (url) {
            window.open(url, "_blank");
            return;
          }
          toast.error("Không tìm thấy link file Excel.");
        },
      }
    );
  };

  const handleGroupSettings = (group: ICommissionGroupResponse) => {
    setSelectedCommissionGroup(group);
    setShowGroupModal(true);
  };

  const handleEmployeeEdit = (
    employee: IEmployeeCommission,
    group: ICommissionGroupResponse
  ) => {
    setSelectedEmployee(employee);
    setSelectedCommissionGroup(group);
    setShowGroupModal(true);
  };

  const handleAddEmployees = (group: ICommissionGroupResponse) => {
    setSelectedCommissionGroup(group);
    setShowAddEmployeeModal(true);
  };

  const handleDeleteEmployee = (
    employeeId: number,
    groupId: number,
    employeeName: string
  ) => {
    setEmployeeToDelete({ employeeId, groupId, name: employeeName });
    setShowDeleteDialog(true);
  };

  const confirmDeleteEmployee = () => {
    // if (!employeeToDelete) return;
    // setEmployeeGroups((groups) =>
    //   groups.map((group) => {
    //     if (group.id === employeeToDelete.groupId) {
    //       return {
    //         ...group,
    //         employees: group.employees.filter(
    //           (emp) => emp.id !== employeeToDelete.employeeId
    //         ),
    //       };
    //     }
    //     return group;
    //   })
    // );
    // toast.success(`Đã xóa nhân viên ${employeeToDelete.name}`);
    // setShowDeleteDialog(false);
    // setEmployeeToDelete(null);
  };

  const handleDeleteGroup = (groupId: number, groupName: string) => {
    setGroupToDelete({ id: groupId, name: groupName });
    setShowDeleteGroupDialog(true);
  };

  const confirmDeleteGroup = async () => {
    if (!groupToDelete) return;

    try {
      await deleteGroupMutation.mutateAsync(groupToDelete.id);
      toast.success(`Đã xóa nhóm ${groupToDelete.name}`);
      setShowDeleteGroupDialog(false);
      setGroupToDelete(null);
    } catch (error) {
      toast.error("Có lỗi xảy ra khi xóa nhóm");
      console.error(" Error deleting group:", error);
    }
  };

  return (
    <>
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-white border-b border-slate-200 p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h1 className="text-lg font-bold text-slate-900">
                Hoa hồng nhân viên
              </h1>
              <p className="text-sm text-slate-600">
                {serviceData
                  ? `Cấu hình cho: ${serviceData.name} - ${serviceData.code}`
                  : "Chọn dịch vụ để cấu hình"}
              </p>
            </div>
            <div className="flex items-center space-x-2">
              {!!serviceId ||
                (!!productId && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowAddGroupModal(true)}
                    className="border-cyan-200 text-cyan-700 hover:bg-cyan-50 hover:text-cyan-800"
                  >
                    <Users className="w-4 h-4 mr-1.5" />
                    Thêm nhóm Nhân viên
                  </Button>
                ))}

              <Button
                variant="outline"
                size="sm"
                onClick={handleExportExcel}
                disabled={isExportingCommission}
              >
                <FileDown className="w-4 h-4 mr-1.5" />
                {isExportingCommission ? "Đang xuất..." : "Xuất Excel"}
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowQuickModal(true)}
              >
                Cài đặt nhanh
              </Button>
              <Button
                size="sm"
                onClick={() => setShowAdvancedModal(true)}
                className="bg-cyan-600 hover:bg-cyan-700"
              >
                <Settings className="w-4 h-4 mr-1.5" />
                Cài đặt nâng cao
              </Button>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Lọc theo tên/mã nhân viên"
                value={searchEmployee}
                onChange={(e) => setSearchEmployee(e.target.value)}
                className="pl-9 h-9"
              />
            </div>
            {/* <Select defaultValue="employees">
              <SelectTrigger className="w-[200px] h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="employees">Xem theo nhân viên</SelectItem>
                <SelectItem value="products">Xem theo sản phẩm</SelectItem>
              </SelectContent>
            </Select> */}
          </div>
        </div>

        {/* Employee Groups Table */}
        <div className="flex-1 overflow-auto p-4">
          <div className="bg-white rounded-lg border border-slate-200">
            {commissionData &&
              commissionData?.map((group) => (
                <div
                  key={group.id}
                  className="border-b border-slate-200 last:border-b-0"
                >
                  {/* Group Header */}
                  <div className="bg-slate-50 px-4 py-3 flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        {group.name}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {group.employees.length} nhân viên • Cập nhật:{" "}
                        {getDateTime(group.created_date) || "Chưa cập nhật"}
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleAddEmployees(group)}
                        className="h-8 border-cyan-200 text-cyan-700 hover:bg-cyan-50 hover:text-cyan-800"
                      >
                        <UserPlus className="w-3.5 h-3.5 mr-1.5" />
                        Thêm nhân viên
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => handleGroupSettings(group)}
                        className="h-8 bg-cyan-600 hover:bg-cyan-700"
                      >
                        <Settings className="w-3.5 h-3.5 mr-1.5" />
                        Cài đặt cho cả nhóm
                      </Button>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 w-8 p-0 bg-transparent"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() =>
                              handleDeleteGroup(group.id, group.name)
                            }
                            className="text-red-600 focus:text-red-700 focus:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Xóa nhóm
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>

                  {/* Commission Display for Group */}
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/50">
                          <th className="px-4 py-3 text-left text-xs font-semibold text-slate-700 min-w-[200px]">
                            Tên nhân viên
                          </th>
                          <th className="px-4 py-3 text-center text-xs font-semibold text-slate-700 min-w-[140px]">
                            Hoa hồng tư vấn
                          </th>
                          <th className="px-4 py-3 text-center text-xs font-semibold text-slate-700 min-w-[140px]">
                            Hoa hồng bán hàng
                          </th>
                          <th className="px-4 py-3 text-center text-xs font-semibold text-slate-700 min-w-[140px]">
                            Hoa hồng làm dịch vụ
                          </th>
                          <th className="px-4 py-3 text-center text-xs font-semibold text-slate-700 min-w-[160px]">
                            Hoa hồng giới thiệu khách
                          </th>
                          <th className="px-4 py-3 text-center text-xs font-semibold text-slate-700 min-w-[100px]">
                            Hành động
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {group.employees.length > 0 ? (
                          group.employees.map((employee, index) => (
                            <tr
                              key={employee.employee_id}
                              className="border-b border-slate-100 hover:bg-slate-50"
                            >
                              <td className="px-4 py-3">
                                <div className="flex items-center space-x-2">
                                  <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-cyan-400 to-cyan-600 flex items-center justify-center text-white text-xs font-bold">
                                    {employee.employee_name.substring(0, 2)}
                                  </div>
                                  <div>
                                    <div className="text-sm font-medium text-slate-900">
                                      {employee.employee_name}
                                    </div>
                                    <div className="text-xs text-slate-500">
                                      Mã: {employee?.code || "-"}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-3 text-center">
                                <span className="inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  {
                                    employee.commission_settings
                                    .consulting_commission_type ===
                                  UnitOfCommission.VND ? formatCurrencyVND(employee.commission_settings
                                      .consulting_commission) : employee.commission_settings
                                      .consulting_commission + "%"
                                  }
                                  
                                </span>
                              </td>
                              <td className="px-4 py-3 text-center">
                                <span className="inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                                  {
                                    employee.commission_settings
                                    .sales_commission_type ===
                                  UnitOfCommission.VND ? formatCurrencyVND(employee.commission_settings
                                      .sales_commission) : employee.commission_settings
                                      .sales_commission + "%"
                                  }
                                  
                                </span>
                              </td>
                              <td className="px-4 py-3 text-center">
                                <span className="inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                                  {
                                    employee.commission_settings
                                    .service_commission_type ===
                                  UnitOfCommission.VND ? formatCurrencyVND(employee.commission_settings
                                      .service_commission) : employee.commission_settings
                                      .service_commission + "%"
                                  }
                                  
                                </span>
                              </td>
                              <td className="px-4 py-3 text-center">
                                <span className="inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                                  {
                                    employee.commission_settings
                                    .referral_commission_type ===
                                  UnitOfCommission.VND ? formatCurrencyVND(employee.commission_settings
                                      .referral_commission) : employee.commission_settings
                                      .referral_commission + "%"
                                  }

                                </span>
                              </td>
                              <td className="px-4 py-3 text-center">
                                <div className="flex items-center justify-center space-x-1">
                                  <TooltipProvider>
                                    <Tooltip>
                                      <TooltipTrigger asChild>
                                        <Button
                                          size="sm"
                                          variant="ghost"
                                          onClick={() =>
                                            handleEmployeeEdit(employee, group)
                                          }
                                          className="h-8 text-cyan-600 hover:text-cyan-700 hover:bg-cyan-50"
                                        >
                                          <SquarePen className="w-4 h-4" />
                                        </Button>
                                      </TooltipTrigger>
                                      <TooltipContent>
                                        <p className="text-xs">
                                          Cập nhật lúc:{" "}
                                          {employee?.updated_date ||
                                            "Chưa cập nhật"}
                                        </p>
                                      </TooltipContent>
                                    </Tooltip>
                                  </TooltipProvider>
                                  <TooltipProvider>
                                    <Tooltip>
                                      <TooltipTrigger asChild>
                                        <Button
                                          size="sm"
                                          variant="ghost"
                                          onClick={() =>
                                            handleDeleteEmployee(
                                              employee.employee_id,
                                              group.id,
                                              employee.employee_name
                                            )
                                          }
                                          className="h-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                                        >
                                          <Trash2 className="w-4 h-4" />
                                        </Button>
                                      </TooltipTrigger>
                                      <TooltipContent>
                                        <p className="text-xs">Xóa nhân viên</p>
                                      </TooltipContent>
                                    </Tooltip>
                                  </TooltipProvider>
                                </div>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td
                              colSpan={6}
                              className="text-center text-sm py-4"
                            >
                              Không có dữ liệu
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}

            {commissionData?.length === 0 && !!serviceId && (
              <p className="text-center py-4">Không có dữ liệu</p>
            )}
            {isLoading && (
              <p className="text-center py-4">Đang tải dữ liệu...</p>
            )}

            {commissionData?.length === 0 && !serviceId && (
              <p className="text-center py-4">Vui lòng chọn sản phẩm/dịch vụ</p>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      <QuickCommissionModal
        open={showQuickModal}
        onOpenChange={setShowQuickModal}
      />
      <GroupCommissionModal
        open={showGroupModal}
        onOpenChange={(open) => {
          setShowGroupModal(open);
          if (!open) {
            setSelectedCommissionGroup(null);
            setSelectedEmployee(null);
          }
        }}
        group={selectedCommissionGroup || undefined}
        employee={selectedEmployee || undefined}
      />
      <AdvancedCommissionModal
        open={showAdvancedModal}
        onOpenChange={setShowAdvancedModal}
        onSave={(settings) => {
          console.log(" Advanced settings:", settings);
          toast.success("Đã lưu cài đặt nâng cao");
          setShowAdvancedModal(false);
        }}
      />
      <AddEmployeeModal
        open={showAddEmployeeModal}
        onOpenChange={(open) => {
          setShowAddEmployeeModal(open);
          if (!open) setSelectedCommissionGroup(null);
        }}
        commissionGroup={selectedCommissionGroup || undefined}
      />
      <AddEmployeeGroupModal
        open={showAddGroupModal}
        onOpenChange={setShowAddGroupModal}
        service={serviceData}
        product={productData}
        target={target}
      />
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận xóa nhân viên</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc chắn muốn xóa nhân viên{" "}
              <span className="font-semibold text-slate-900">
                {employeeToDelete?.name}
              </span>{" "}
              khỏi nhóm? Hành động này không thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteEmployee}
              className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
            >
              Xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog
        open={showDeleteGroupDialog}
        onOpenChange={setShowDeleteGroupDialog}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận xóa nhóm hoa hồng</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc chắn muốn xóa nhóm{" "}
              <span className="font-semibold text-slate-900">
                {groupToDelete?.name}
              </span>
              ? Tất cả cài đặt hoa hồng của nhóm này sẽ bị xóa. Hành động này
              không thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteGroup}
              className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
              disabled={deleteGroupMutation.isPending}
            >
              {deleteGroupMutation.isPending ? "Đang xóa..." : "Xóa nhóm"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
