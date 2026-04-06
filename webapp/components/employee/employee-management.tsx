"use client"

import { useState } from "react"
import { Search, UserPlus, Upload, Download, Edit2, Trash2, Users, Eye, BarChart3 } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { toast } from "sonner"
import { EmployeeModal } from "./employee-modal"
import { EmployeeDetailPanel } from "./employee-detail-panel"
import { useDeleteEmployee, useGetListEmployee, useUpdateEmployee } from "@/queries/employee"
import type { IEmployeeListItem, IEmployeeSearchParams } from "@/lib/api/employee"
import { useAuth } from "@/contexts/auth-context"
import { Permission } from "@/lib/auth/types"
import { EmployeeStatus, getEmployeeStatusLabel } from "@/lib/types/enum"
import { EmployeeStatusFilter } from "./employee-status-filter"
import { EmployeeBranchFilter } from "./employee-branch-filter"
import { EmployeePositionFilter } from "./employee-position-filter"

const formatDisplayDate = (value?: string | null) => {
  if (!value) return "Chưa cập nhật"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "Chưa cập nhật"

  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date)
}

const getEmployeeInitial = (fullName?: string | null) => {
  return fullName?.trim()?.charAt(0)?.toUpperCase() || "N"
}

const normalizeEmployeeStatus = (status?: number | null) => {
  return status === EmployeeStatus.Absence ? EmployeeStatus.Working : status
}

export function EmployeeManagement() {
  const { hasPermission } = useAuth()
  const [searchQuery, setSearchQuery] = useState("")
  const [workBranchFilter, setWorkBranchFilter] = useState<string>("all")
  const [positionFilter, setPositionFilter] = useState<string>("all")
  const [selectedEmployee, setSelectedEmployee] = useState<IEmployeeListItem | null>(null)
  const [employeeToDelete, setEmployeeToDelete] = useState<IEmployeeListItem | null>(null)
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [isDetailPanelOpen, setIsDetailPanelOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)

  const [searchParams, setSearchParams] = useState<IEmployeeSearchParams>({
    employee_status: EmployeeStatus.Working,
  })

  const { data: employees } = useGetListEmployee(searchParams)
  const employeesData = employees?.pages.flatMap((page) => page.items) || []
  const workingCount = employeesData.filter(
    (employee: IEmployeeListItem) => normalizeEmployeeStatus(employee.employee_status) === EmployeeStatus.Working,
  ).length
  const resignedCount = employeesData.filter(
    (employee: IEmployeeListItem) => normalizeEmployeeStatus(employee.employee_status) === EmployeeStatus.Resigned,
  ).length
  const { mutate: updateEmployee, isPending: isUpdatingEmployee } = useUpdateEmployee()
  const { mutate: deleteEmployee } = useDeleteEmployee()

  const onSelectStatus = (status: EmployeeStatus) => {
    setSearchParams((prev) => ({
      ...prev,
      employee_status: status,
      page_index: 1,
    }))
  }

  const handleRequestDeleteEmployee = (employee: IEmployeeListItem) => {
    setEmployeeToDelete(employee)
    setIsDeleteDialogOpen(true)
  }

  const handleConfirmDeleteEmployee = () => {
    if (!employeeToDelete?.id) return

    deleteEmployee(employeeToDelete.id, {
      onSuccess: () => {
        setSearchParams({ ...searchParams, page_index: 1 })
        setIsDeleteDialogOpen(false)
        setEmployeeToDelete(null)
        toast.success("Đã xóa nhân viên thành công")
      },
      onError: (error) => {
        toast.error(error.message || "Xóa nhân viên thất bại")
      },
    })
  }

  const handleViewEmployee = (employee: IEmployeeListItem) => {
    setSelectedEmployee(employee)
    setIsDetailPanelOpen(true)
  }

  const handleEditEmployee = (employee: IEmployeeListItem) => {
    setSelectedEmployee(employee)
    setIsDetailPanelOpen(false)
    setIsAddModalOpen(true)
  }

  const handleDeactivateEmployee = (employee: IEmployeeListItem) => {
    if (!employee?.id) return

    const shouldDeactivate = window.confirm(
      `Xác nhận chuyển nhân viên "${employee.full_name}" sang trạng thái đã nghỉ việc?`,
    )
    if (!shouldDeactivate) return

    updateEmployee(
      {
        id: employee.id,
        full_name: employee.full_name || "",
        phone_number: employee.phone_number || "",
        email: employee.email || undefined,
        avatar: employee.avatar || undefined,
        address_line: employee.address_line || undefined,
        ward: employee.ward || undefined,
        district: employee.district || undefined,
        city: employee.city || undefined,
        started_date: employee.started_date || null,
        is_active: false,
        employee_status: EmployeeStatus.Resigned,
        position_id: Number(employee.position_id || 0),
        role: Number(employee.role ?? 1),
        branch_ids:
          employee.branches?.map((branch) => Number(branch.id)).filter(Number.isFinite) ||
          (typeof employee.branch_id === "number" ? [employee.branch_id] : []),
        payroll_branch_id:
          employee.branches?.[0]?.id ??
          employee.branch_id ??
          null,
        password: "",
      },
      {
        onSuccess: () => {
          toast.success("Đã cập nhật nhân viên sang trạng thái đã nghỉ việc")
          setSelectedEmployee((prev) =>
            prev?.id === employee.id
              ? {
                  ...prev,
                  is_active: false,
                  employee_status: EmployeeStatus.Resigned,
                }
              : prev,
          )
          setSearchParams((prev) => ({ ...prev }))
        },
        onError: (error) => {
          toast.error(error.message || "Cập nhật trạng thái nhân viên thất bại")
        },
      },
    )
  }

  const onSelectBranch = (branchId: string) => {
    setWorkBranchFilter(branchId)
    if (branchId === "all") {
      setSearchParams((prev) => ({
        ...prev,
        branch_id: undefined,
        branch_ids: undefined,
        page_index: 1,
      }))
      return
    }
    setSearchParams((prev) => ({
      ...prev,
      branch_id: undefined,
      branch_ids: [Number(branchId)],
      page_index: 1,
    }))
  }

  const onSelectPosition = (positionId: string) => {
    if (positionId === "all") {
      setSearchParams((prev) => ({
        ...prev,
        position_id: undefined,
        page_index: 1,
      }))
      return
    }
    setSearchParams((prev) => ({
      ...prev,
      position_id: Number(positionId),
      page_index: 1,
    }))
  }

  const getStatusBadgeClass = (employee: IEmployeeListItem) => {
    const normalizedStatus = normalizeEmployeeStatus(employee.employee_status)

    if (!employee.is_active) {
      return "border-slate-300 text-slate-700 bg-slate-100 font-normal"
    }

    switch (normalizedStatus) {
      case EmployeeStatus.Resigned:
        return "border-red-200 text-red-700 bg-red-50 font-normal"
      default:
        return "border-green-200 text-green-700 bg-green-50 font-normal"
    }
  }

  const getStatusLabel = (employee: IEmployeeListItem) => {
    const normalizedStatus = normalizeEmployeeStatus(employee.employee_status)

    if (!employee.is_active) {
      return "Ngưng hoạt động"
    }

    return getEmployeeStatusLabel(normalizedStatus)
  }

  return (
    <div className="flex h-screen bg-slate-50">
      <div className="w-64 border-r border-slate-200 bg-white flex flex-col">
        {/* Sidebar Header */}
        <div className="p-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-blue-500 flex items-center justify-center">
              <Users className="h-5 w-5 text-white" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Danh sách nhân viên</h2>
              <p className="text-xs text-slate-500">Quản lý thông tin nhân viên</p>
            </div>
          </div>
        </div>

        {/* Summary Card */}
        <div className="p-4 border-b border-slate-200">
          <div className="bg-slate-50 rounded-lg p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-600">Tổng nhân viên</span>
              <Users className="h-4 w-4 text-slate-400" />
            </div>
            <div className="text-2xl font-bold text-slate-900">{employeesData.length}</div>
            <div className="mt-3 grid grid-cols-1 gap-2 border-t border-slate-200 pt-3">
              <div className="flex items-center gap-1.5">
                <div className="h-2 w-2 rounded-full bg-green-500"></div>
                <span className="text-xs text-slate-600">
                  {workingCount} đang làm
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="h-2 w-2 rounded-full bg-slate-400"></div>
                <span className="text-xs text-slate-600">
                  {resignedCount} đã nghỉ
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Filters Section */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          <EmployeeStatusFilter
            statusFilter={searchParams.employee_status as EmployeeStatus}
            onSelectStatus={onSelectStatus}
          />
          <EmployeeBranchFilter value={workBranchFilter} onSelectBranch={onSelectBranch} />
          <EmployeePositionFilter onSelectPosition={onSelectPosition} />
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-slate-200">
          <div className="text-xs text-slate-500 text-center">
            Hiển thị <span className="font-semibold text-slate-700">{employeesData.length}</span> /{" "}
            {employeesData.length} nhân viên
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-white border-b border-slate-200 p-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex-1 max-w-md relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Tìm theo mã, tên nhân viên"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex items-center gap-2">
              {hasPermission(Permission.VIEW_REPORTS) ? (
                <Button asChild variant="outline" className="border-blue-200 text-blue-700 hover:bg-blue-50 hover:border-blue-300">
                  <Link href="/reports/employee-revenue">
                    <BarChart3 className="h-4 w-4 mr-2" />
                    Báo cáo doanh thu
                  </Link>
                </Button>
              ) : null}
              <Button
                onClick={() => {
                  setSelectedEmployee(null)
                  setIsAddModalOpen(true)
                }}
                className="bg-blue-500 hover:bg-blue-600 text-white"
              >
                <UserPlus className="h-4 w-4 mr-2" />
                Nhân viên
              </Button>
              <Button variant="outline">
                <Upload className="h-4 w-4 mr-2" />
                Nhập file
              </Button>
              <Button variant="outline">
                <Download className="h-4 w-4 mr-2" />
                Xuất file
              </Button>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="flex-1 overflow-auto p-4">
          <div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="text-left p-3 text-xs font-semibold text-slate-700 uppercase tracking-wider">Ảnh</th>
                  <th className="text-left p-3 text-xs font-semibold text-slate-700 uppercase tracking-wider">
                    Mã nhân viên
                  </th>
                  <th className="text-left p-3 text-xs font-semibold text-slate-700 uppercase tracking-wider">
                    Tên nhân viên
                  </th>
                  <th className="text-left p-3 text-xs font-semibold text-slate-700 uppercase tracking-wider">
                    Số điện thoại
                  </th>
                  <th className="text-left p-3 text-xs font-semibold text-slate-700 uppercase tracking-wider">Email</th>
                  <th className="text-left p-3 text-xs font-semibold text-slate-700 uppercase tracking-wider">
                    Ngày bắt đầu
                  </th>
                  <th className="text-left p-3 text-xs font-semibold text-slate-700 uppercase tracking-wider">
                    Chi nhánh
                  </th>
                  <th className="text-left p-3 text-xs font-semibold text-slate-700 uppercase tracking-wider">
                    Chức danh
                  </th>
                  <th className="text-left p-3 text-xs font-semibold text-slate-700 uppercase tracking-wider">
                    Trạng thái
                  </th>
                  <th className="text-right p-3 text-xs font-semibold text-slate-700 uppercase tracking-wider">
                    Hành động
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employeesData.length > 0 ? (
                  employeesData.map((employee: IEmployeeListItem) => (
                    <tr
                      key={employee.id}
                      className="hover:bg-slate-50 transition-colors cursor-pointer"
                      onClick={() => handleViewEmployee(employee)}
                    >
                      <td className="p-3">
                        <Avatar className="h-9 w-9">
                          <AvatarImage src={employee.avatar || "/placeholder-user.jpg"} />
                          <AvatarFallback className="bg-blue-500 text-white text-sm font-medium">
                            {getEmployeeInitial(employee.full_name)}
                          </AvatarFallback>
                        </Avatar>
                      </td>
                      <td className="p-3 text-sm font-medium text-slate-900">{employee.code ?? "—"}</td>
                      <td className="p-3 text-sm font-medium text-blue-600 hover:underline cursor-pointer">
                        {employee.full_name}
                      </td>
                      <td className="p-3 text-sm text-slate-600">{employee.phone_number || "—"}</td>
                      <td className="p-3 text-sm text-slate-600">{employee.email || "—"}</td>
                      <td className="p-3 text-sm text-slate-600">
                        {formatDisplayDate(employee.started_date)}
                      </td>
                      <td className="p-3">
                        <Badge variant="outline" className="border-blue-200 text-blue-700 bg-blue-50 font-normal">
                          {employee.branch_name || employee.branches?.[0]?.branch_name || "Chưa cập nhật"}
                        </Badge>
                      </td>
                      <td className="p-3">
                        <Badge variant="outline" className="border-slate-200 text-slate-700 bg-slate-50 font-normal">
                          {employee.position_name}
                        </Badge>
                      </td>
                      <td className="p-3">
                        <Badge
                          variant="outline"
                          className={getStatusBadgeClass(employee)}
                        >
                          {getStatusLabel(employee)}
                        </Badge>
                      </td>
                      <td className="p-3">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleViewEmployee(employee)
                            }}
                            className="h-8 w-8 p-0 hover:bg-blue-50 text-slate-600 hover:text-blue-600"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleEditEmployee(employee)
                            }}
                            className="h-8 w-8 p-0 hover:bg-slate-100 text-slate-600 hover:text-slate-900"
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleRequestDeleteEmployee(employee)
                            }}
                            className="h-8 w-8 p-0 hover:bg-red-50 text-slate-600 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={10} className="h-32 text-center text-sm text-slate-500">
                      Không có dữ liệu
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modals */}
      <EmployeeModal
        open={isAddModalOpen}
        onOpenChange={(open) => {
          setIsAddModalOpen(open)
          if (!open) {
            setSelectedEmployee(null)
          }
        }}
        employee={selectedEmployee}
      />
      <EmployeeDetailPanel
        employee={selectedEmployee}
        open={isDetailPanelOpen}
        onEdit={handleEditEmployee}
        onDeactivate={handleDeactivateEmployee}
        isUpdating={isUpdatingEmployee}
        onOpenChange={(open) => {
          setIsDetailPanelOpen(open)
          if (!open) {
            setSelectedEmployee(null)
          }
        }}
      />
      <AlertDialog
        open={isDeleteDialogOpen}
        onOpenChange={(open) => {
          setIsDeleteDialogOpen(open)
          if (!open) {
            setEmployeeToDelete(null)
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận xóa nhân viên</AlertDialogTitle>
            <AlertDialogDescription>
              {employeeToDelete
                ? `Bạn có chắc chắn muốn xóa nhân viên "${employeeToDelete.full_name}" không? Thao tác này không thể hoàn tác.`
                : "Bạn có chắc chắn muốn xóa nhân viên này không?"}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDeleteEmployee}
              className="bg-red-600 hover:bg-red-700"
            >
              Xóa nhân viên
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
