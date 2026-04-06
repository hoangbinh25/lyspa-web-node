"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Search,
  Plus,
  Download,
  Upload,
  Filter,
  ChevronDown,
  Edit,
  Trash2,
  User,
} from "lucide-react";
import { CrudModal } from "./crud-modal";
import { ConfirmationDialog } from "./confirmation-dialog";
import { useCreatePosition, useGetListPosition } from "@/queries/position";
import { IPositionListItem } from "@/lib/api/position";
import {
  useCreateEmployee,
  useDeleteEmployee,
  useGetListEmployee,
  useUpdateEmployee,
} from "@/queries/employee";
import { IEmployeeListItem, IEmployeeSearchParams } from "@/lib/api/employee";
import { useGetBranchList } from "@/queries/branches";
import { IBranchListItem } from "@/lib/api/branch";
import { toast } from "../ui/use-toast";
import { EmployeeStatus } from "@/lib/types/enum";

export function EmployeeCategories() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPosition, setSelectedPosition] =
    useState<IPositionListItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit" | "view">(
    "create"
  );
  const [selectedEmployee, setSelectedEmployee] =
    useState<IEmployeeListItem | null>(null);
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false);
  const [employeeToDelete, setEmployeeToDelete] = useState<any>(null);
  const [newPositionName, setNewPositionName] = useState("");

  const [searchParams, setSearchParams] = useState<IEmployeeSearchParams>({});

  const { data: positions } = useGetListPosition();
  const { mutate: createPosition } = useCreatePosition();

  const { data: employees } = useGetListEmployee(searchParams);
  const employeesData = employees?.pages.flatMap((page) => page.items) || [];
  const { mutate: createEmployee, isPending: isCreatingEmployee } =
    useCreateEmployee();
  const { mutate: updateEmployee, isPending: isUpdatingEmployee } =
    useUpdateEmployee();
  const { mutate: deleteEmployee, isPending: isDeletingEmployee } =
    useDeleteEmployee();

  const { data: branches } = useGetBranchList({});
  const branchesData = branches?.pages.flatMap((page) => page.items) || [];
  const defaultEmployeeFormData = useMemo(
    () => ({
      is_active: true,
      employee_status: EmployeeStatus.Working,
      branch_id: branchesData[0]?.id ?? "",
    }),
    [branchesData],
  );

  const employeeFields = useMemo(
    () => [
      {
        key: "full_name",
        label: "Tên nhân viên",
        type: "text" as const,
        required: true,
      },
      {
        key: "position_id",
        label: "Vị trí công việc",
        type: "select" as const,
        required: true,
        options: positions?.items?.map((pos: IPositionListItem) => ({
          value: pos.id,
          label: pos.name,
        })),
      },
      {
        key: "phone_number",
        label: "Số điện thoại",
        type: "text" as const,
        required: true,
      },
      { key: "email", label: "Email", type: "text" as const, required: true },
      {
        key: "password",
        label: "Mật khẩu",
        type: "password" as const,
        required: modalMode === "create",
      },
      {
        key: "confirm_password",
        label: "Xác nhận mật khẩu",
        type: "password" as const,
        required: modalMode === "create",
      },
      {
        key: "branch_id",
        label: "Chi nhánh",
        type: "select" as const,
        required: true,
        valueType: "number" as const,
        options: branchesData.map((branch: IBranchListItem) => ({
          value: branch.id,
          label: branch.branch_name,
        })),
      },
      // { key: "address", label: "Địa chỉ", type: "text" as const },
      {
        key: "started_date",
        label: "Ngày bắt đầu làm việc",
        type: "date" as const,
      },
      {
        key: "employee_status",
        label: "Trạng thái làm việc",
        type: "select" as const,
        required: true,
        valueType: "number" as const,
        options: [
          { value: EmployeeStatus.Working, label: "Đang làm việc" },
          { value: EmployeeStatus.Resigned, label: "Đã nghỉ việc" },
          { value: EmployeeStatus.Absence, label: "Nghỉ phép / Vắng mặt" },
        ],
      },
      {
        key: "is_active",
        label: "Tình trạng tài khoản",
        type: "select" as const,
        required: true,
        valueType: "boolean" as const,
        options: [
          { value: true, label: "Hoạt động" },
          { value: false, label: "Ngưng hoạt động" },
        ],
      },
    ],
    [positions, branches, modalMode]
  );

  const handlePositionSelect = (position: IPositionListItem | null) => {
    if (position) {
      setSelectedPosition(position);
      setSearchParams((prev) => ({ ...prev, position_id: position?.id }));
    } else {
      setSelectedPosition(null);
      setSearchParams((prev) => {
        const params = { ...prev };
        delete params.position_id;
        return params;
      });
    }
  };

  const handleSearch = (term: string) => {
    setSearchTerm(term);
    setSearchParams((prev) => ({ ...prev, text_search: term }));
  };

  const handleCreateEmployee = () => {
    setSelectedEmployee(null);
    setModalMode("create");
    setIsModalOpen(true);
  };

  const handleEditEmployee = (employee: any) => {
    setSelectedEmployee({
      ...employee,
      branch_id:
        employee?.branch_id ??
        employee?.branches?.[0]?.id ??
        employee?.payroll_branch_id ??
        "",
      is_active: Boolean(employee?.is_active ?? true),
      employee_status: Number(employee?.employee_status ?? EmployeeStatus.Working),
    });
    setModalMode("edit");
    setIsModalOpen(true);
  };

  const handleViewEmployee = (employee: any) => {
    setSelectedEmployee({
      ...employee,
      branch_id:
        employee?.branch_id ??
        employee?.branches?.[0]?.id ??
        employee?.payroll_branch_id ??
        "",
      is_active: Boolean(employee?.is_active ?? true),
      employee_status: Number(employee?.employee_status ?? EmployeeStatus.Working),
    });
    setModalMode("view");
    setIsModalOpen(true);
  };

  const handleDeleteEmployee = (employee: any) => {
    setEmployeeToDelete(employee);
    setIsConfirmDialogOpen(true);
  };

  const handleSaveEmployee = (data: any) => {
    const branchId =
      typeof data.branch_id === "number"
        ? data.branch_id
        : Number(data.branch_id || 0);
    const normalizedIsActive =
      typeof data.is_active === "boolean"
        ? data.is_active
        : String(data.is_active) === "true";
    const normalizedEmployeeStatus = Number(
      data.employee_status ?? EmployeeStatus.Working,
    );
    const body = {
      full_name: data.full_name || "",
      position_id: Number(data.position_id || 0),
      phone_number: data.phone_number || "",
      email: data.email || "",
      password: data.password || "",
      started_date: data.started_date || null,
      is_active: normalizedIsActive,
      employee_status: normalizedEmployeeStatus,
      branch_ids: branchId > 0 ? [branchId] : [],
      role: Number(data.role || selectedEmployee?.role || 1),
    };

    if (modalMode === "create") {
      createEmployee(body, {
        onSuccess: () => {
          toast({
            title: "Thành công",
            description: "Đã thêm nhân viên",
          });
          setIsModalOpen(false);
        },
        onError: (error) => {
          toast({
            title: "Thất bại",
            description: error.message || "Thêm nhân viên thất bại",
          });
        },
      });
    } else if (modalMode === "edit") {
      updateEmployee(
        { ...body, id: selectedEmployee?.id },
        {
          onSuccess: () => {
            toast({
              title: "Thành công",
              description: "Đã cập nhật nhân viên",
            });
            setIsModalOpen(false);
          },
          onError: (error) => {
            toast({
              title: "Thất bại",
              description:
                error.message || "Chỉnh sửa nhân viên thất bại",
            });
          },
        }
      );
    }
  };

  const confirmDeleteEmployee = () => {
    if (employeeToDelete) {
      deleteEmployee(employeeToDelete.id, {
        onSuccess: () => {
          setSearchParams({ ...searchParams, page_index: 1 });
          toast({
            title: "Thành công",
            description: "Đã xóa nhân viên",
          });
          setEmployeeToDelete(null);
          setIsConfirmDialogOpen(false);
        },
        onError: (error) => {
          toast({
            title: "Thất bại",
            description: error.message || "Xóa nhân viên thất bại",
          });
        },
      });
    }
  };

  const getEmployeeStatusMeta = (employee: IEmployeeListItem) => {
    if (!employee.is_active) {
      return {
        label: "Ngưng hoạt động",
        className: "bg-slate-200 text-slate-800",
      };
    }

    switch (employee.employee_status) {
      case EmployeeStatus.Resigned:
        return {
          label: "Đã nghỉ việc",
          className: "bg-red-100 text-red-800",
        };
      case EmployeeStatus.Absence:
        return {
          label: "Nghỉ phép / Vắng mặt",
          className: "bg-yellow-100 text-yellow-800",
        };
      default:
        return {
          label: "Đang làm việc",
          className: "bg-green-100 text-green-800",
        };
    }
  };

  const handleCreatePosition = () => {
    if (!newPositionName) return;
    createPosition(
      { name: newPositionName },
      {
        onSuccess: () => {
          setNewPositionName("");
          setIsModalOpen(false);
        },
      }
    );
  };

  return (
    <div className="flex h-full">
      {/* Left Sidebar - Positions */}
      <div className="w-64 bg-white/80 backdrop-blur-sm border-r border-white/20 flex flex-col">
        <div className="p-4 border-b border-gray-100">
          <h3 className="font-semibold text-[#323130] mb-3">
            Vị trí công việc
          </h3>
          <div className="space-y-2">
            <button
              onClick={() => handlePositionSelect(null)}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                selectedPosition === null
                  ? "bg-gradient-to-r from-[#4a90e2] to-[#3f7bc0] text-white"
                  : "text-[#323130] hover:bg-gray-50"
              }`}
            >
              Tất cả
            </button>
            {positions?.items.map((position: IPositionListItem) => (
              <button
                key={position.id}
                onClick={() => handlePositionSelect(position)}
                className={`w-full cursor-pointer text-left px-3 py-2 rounded-lg text-sm transition-colors flex items-center justify-between ${
                  selectedPosition?.id === position.id
                    ? "bg-gradient-to-r from-[#4a90e2] to-[#3f7bc0] text-white"
                    : "text-[#323130] hover:bg-gray-50"
                }`}
              >
                <span>{position.name}</span>
                <span className="text-xs opacity-70">
                  ({position.number_of_member})
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="p-4">
          <Input
            placeholder="nhập tên vị trí..."
            className="mb-2 text-sm"
            value={newPositionName}
            onChange={(e) => setNewPositionName(e.target.value)}
          />
          <Button
            size="sm"
            disabled={!newPositionName}
            className="w-full bg-gradient-to-r from-[#4a90e2] hover:from-[#3f7bc0] to-[#2563eb] text-white disabled:opacity-50"
            onClick={handleCreatePosition}
          >
            <Plus className="w-4 h-4 mr-2" />
            Thêm vị trí
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header Actions */}
        <div className="bg-white/80 backdrop-blur-sm border-b border-white/20 p-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-[#323130]">
              Quản lý nhân viên
            </h2>
            <div className="flex space-x-2">
              <Button
                size="sm"
                className="bg-gradient-to-r from-[#06b6d4] to-[#0891b2] text-white"
              >
                <Upload className="w-4 h-4 mr-2" />
                Nhập từ Excel
              </Button>
              <Button
                size="sm"
                className="bg-gradient-to-r from-[#f59e0b] to-[#d97706] text-white"
              >
                <Download className="w-4 h-4 mr-2" />
                Xuất ra Excel
              </Button>
              <Button
                size="sm"
                className="bg-gradient-to-r from-[#10b981] to-[#059669] text-white"
                onClick={handleCreateEmployee}
              >
                <Plus className="w-4 h-4 mr-2" />
                Thêm nhân viên
              </Button>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Tìm kiếm theo tên, số điện thoại hoặc email"
                value={searchTerm}
                onChange={(e) => handleSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button variant="outline" size="sm">
              <Filter className="w-4 h-4 mr-2" />
              Chi nhánh
              <ChevronDown className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </div>

        {/* Employees Table */}
        <div className="flex-1 overflow-auto p-4">
          <div className="bg-white rounded-lg shadow-sm border border-gray-100">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    <th className="text-left p-3 text-sm font-medium text-[#323130]">
                      Tên nhân viên
                    </th>
                    <th className="text-left p-3 text-sm font-medium text-[#323130]">
                      Vị trí
                    </th>
                    <th className="text-left p-3 text-sm font-medium text-[#323130]">
                      Số điện thoại
                    </th>
                    <th className="text-left p-3 text-sm font-medium text-[#323130]">
                      Email
                    </th>
                    <th className="text-left p-3 text-sm font-medium text-[#323130]">
                      Chi nhánh
                    </th>
                    <th className="text-left p-3 text-sm font-medium text-[#323130]">
                      Trạng thái
                    </th>
                    <th className="text-left p-3 text-sm font-medium text-[#323130]">
                      Thao tác
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {employeesData?.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="text-center py-8 text-gray-500"
                      >
                        Không tìm thấy nhân viên nào
                      </td>
                    </tr>
                  ) : (
                    employeesData?.map(
                      (employee: IEmployeeListItem, index: number) => {
                        const statusMeta = getEmployeeStatusMeta(employee);
                        return (
                        <tr
                          key={employee.id ?? index}
                          className="border-b border-gray-50 hover:bg-gray-50/50"
                        >
                          <td className="p-3">
                            <div className="flex items-center space-x-3">
                              <div className="w-8 h-8 bg-[#4a90e2] rounded-full flex items-center justify-center">
                                <User className="w-4 h-4 text-white" />
                              </div>
                              <span
                                className="font-medium text-[#4a90e2] text-sm cursor-pointer"
                                onClick={() => handleViewEmployee(employee)}
                              >
                                {employee.full_name}
                              </span>
                            </div>
                          </td>
                          <td className="p-3 text-sm text-[#323130]">
                            {employee.position_name}
                          </td>
                          <td className="p-3 text-sm text-[#323130]">
                            {employee.phone_number}
                          </td>
                          <td className="p-3 text-sm text-[#4a90e2]">
                            {employee.email}
                          </td>
                          <td className="p-3 text-sm text-[#323130]">
                            {employee.branch_name ||
                              employee.branches?.[0]?.branch_name ||
                              "Chưa cập nhật"}
                          </td>
                          <td className="p-3">
                            <span
                              className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${statusMeta.className}`}
                            >
                              {statusMeta.label}
                            </span>
                          </td>
                          <td className="p-3">
                            <div className="flex items-center space-x-2">
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-8 w-8 p-0 hover:bg-blue-200 cursor-pointer"
                                onClick={() => handleEditEmployee(employee)}
                              >
                                <Edit className="w-4 h-4 text-[#4a90e2]" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-8 w-8 p-0 hover:bg-red-200 cursor-pointer"
                                onClick={() => handleDeleteEmployee(employee)}
                              >
                                <Trash2 className="w-4 h-4 text-red-500" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      )}
                    )
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <CrudModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveEmployee}
        onDelete={
          modalMode === "edit"
            ? () => handleDeleteEmployee(selectedEmployee)
            : undefined
        }
        title={
          modalMode === "create"
            ? "Thêm nhân viên mới"
            : modalMode === "edit"
            ? "Chỉnh sửa nhân viên"
            : "Chi tiết nhân viên"
        }
        data={modalMode === "create" ? defaultEmployeeFormData : selectedEmployee}
        fields={employeeFields}
        mode={modalMode}
        closeOnSave={false}
      />

      <ConfirmationDialog
        isOpen={isConfirmDialogOpen}
        onClose={() => setIsConfirmDialogOpen(false)}
        onConfirm={confirmDeleteEmployee}
        title="Xác nhận xóa"
        message={`Bạn có chắc chắn muốn xóa nhân viên "${employeeToDelete?.full_name}"? Hành động này không thể hoàn tác.`}
        confirmText="Xóa"
        cancelText="Hủy"
        type="danger"
        isLoading={isDeletingEmployee}
        closeOnConfirm={false}
      />
    </div>
  );
}
