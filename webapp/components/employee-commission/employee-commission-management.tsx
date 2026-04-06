"use client"

import Link from "next/link"
import { Input } from "@/components/ui/input"
import { Search, Settings, FileDown, Users, BarChart3 } from "lucide-react"
import { useMemo, useState, useCallback, useEffect } from "react"
import { CommissionTargetType } from "@/lib/types/enum"
import {
  useDeleteCommissionGroup,
  useGetEmployeeCommissionSettings,
} from "@/queries/employee-commission"
import { Button } from "../ui/button"
import { formatCurrencyVND } from "@/lib/utils/currency"
import {
  createCommissionGroup,
  getByTargetType,
  UnitOfCommission,
  type ICommissionGroupResponse,
  type ICommissionSettings,
  type IEmployeeCommission,
  updateEmployeeCommission,
  updateGroupInfo,
} from "@/lib/api/employee-commission"
import type { IProductListItem } from "@/lib/api/product"
import type { IServiceListItem } from "@/lib/api/service"
import { AddEmployeeGroupModal } from "./add-employee-group-modal"
import { useGetListEmployee } from "@/queries/employee"
import { AddEmployeeModal } from "./add-employee-modal"
import { GroupCommissionModal } from "./group-commission-modal"
import { QuickCommissionModal, type QuickCommissionModalSavePayload } from "./quick-commission-modal"
import { AdvancedCommissionModal } from "./advanced-commission-modal"
import { toast } from "sonner"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../ui/alert-dialog"
import { useExportCommissionReport } from "@/queries/order"
import { useBranch } from "@/contexts/branch-context"
import { queryClient } from "@/queries"

export function EmployeeCommissionManagement() {
  const [searchEmployee, setSearchEmployee] = useState("")
  const [activeTab, setActiveTab] = useState<CommissionTargetType>(CommissionTargetType.Service)
  const [selectedTargetId, setSelectedTargetId] = useState<number | null>(null)

  const [showQuickModal, setShowQuickModal] = useState(false)
  const [showAdvancedModal, setShowAdvancedModal] = useState(false)
  const [showGroupModal, setShowGroupModal] = useState(false)
  const [selectedCommissionGroup, setSelectedCommissionGroup] = useState<ICommissionGroupResponse | null>(null)
  const [selectedEmployeeForEdit, setSelectedEmployeeForEdit] = useState<IEmployeeCommission | null>(null)
  const [showAddEmployeeModal, setShowAddEmployeeModal] = useState(false)
  const [showAddGroupModal, setShowAddGroupModal] = useState(false)
  const [groupToDelete, setGroupToDelete] = useState<{ id: number; name: string } | null>(null)
  const [showDeleteGroupDialog, setShowDeleteGroupDialog] = useState(false)

  const [selectedService, setSelectedService] = useState<IServiceListItem | undefined>(undefined)
  const [selectedProduct, setSelectedProduct] = useState<IProductListItem | undefined>(undefined)
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<number | null>(null)
  const [sidebarSearch, setSidebarSearch] = useState("")

  const { data: employeesData } = useGetListEmployee({ text_search: sidebarSearch, page_size: 50 })
  const employees = employeesData?.pages.flatMap((page) => page.items) || []

  const selectedEmployee = employees.find((e) => e.id === selectedEmployeeId)

  useEffect(() => {
    if (!selectedEmployeeId && employees.length > 0) {
      setSelectedEmployeeId(employees[0].id)
    }
  }, [employees, selectedEmployeeId])

  // API mới giờ đã trả về TẤT CẢ sản phẩm/dịch vụ (bao gồm cả item chưa cấu hình với giá trị = 0)
  // Không cần fetch riêng services/products nữa
  const { data: employeeCommissionSettings, isLoading: isLoadingEmployeeCommission } = useGetEmployeeCommissionSettings(
    selectedEmployeeId ?? undefined,
    activeTab, // 1 = Service, 2 = Product
  )

  const employeeCommissionList = useMemo(() => {
    if (!employeeCommissionSettings || !selectedEmployeeId) return []

    // Helper to normalize commission type: 0 -> VND (2)
    const normalizeType = (type: number) => (type === 0 ? UnitOfCommission.VND : type)
    const getTargetSortId = (setting: (typeof employeeCommissionSettings)[number]) =>
      Number(setting.service_id ?? setting.product_id ?? setting.commission_group_id ?? setting.id ?? 0)

    // API trả về tất cả items (đã cấu hình + chưa cấu hình)
    return [...employeeCommissionSettings]
      .sort((left, right) => getTargetSortId(right) - getTargetSortId(left))
      .map((setting) => {
      const mappedEmployee: IEmployeeCommission = {
        employee_id: setting.employee_id,
        employee_name: setting.employee_name,
        code: selectedEmployee?.code || "",
        created_date: setting.created_at,
        updated_date: setting.updated_at,
        is_active: setting.is_active,
        commission_settings: {
          consulting_commission: setting.consulting_commission,
          consulting_commission_type: normalizeType(setting.consulting_commission_type),
          sales_commission: setting.sales_commission,
          sales_commission_type: normalizeType(setting.sales_commission_type),
          service_commission: setting.service_commission,
          service_commission_type: normalizeType(setting.service_commission_type),
          referral_commission: setting.referral_commission,
          referral_commission_type: normalizeType(setting.referral_commission_type),
        },
      }

      const mappedGroup: ICommissionGroupResponse = {
        id: setting.commission_group_id,
        name: setting.commission_group_name || setting.service_name || setting.product_name || "",
        description: "",
        target_type: setting.target_type,
        service_id: setting.service_id ?? undefined,
        service_name: setting.service_name ?? undefined,
        product_id: setting.product_id ?? undefined,
        product_name: setting.product_name ?? undefined,
        is_active: setting.is_active,
        created_date: setting.created_at,
        updated_date: setting.updated_at,
        employees: [mappedEmployee],
      }

      return {
        ...mappedGroup,
        rowKey: [
          setting.id || "new",
          setting.commission_group_id || "group",
          setting.target_type,
          setting.service_id || "service",
          setting.product_id || "product",
          setting.employee_id,
        ].join("-"),
        empCommission: mappedEmployee,
        // Thêm flag để phân biệt đã/chưa cấu hình (theo tài liệu: id > 0 = đã cấu hình)
        isConfigured: setting.id > 0 && setting.commission_group_id > 0,
      }
    })
  }, [employeeCommissionSettings, selectedEmployeeId, selectedEmployee])

  const { selectedBranchId } = useBranch()
  const { mutate: exportCommission, isPending: isExportingCommission } = useExportCommissionReport()
  const deleteGroupMutation = useDeleteCommissionGroup()

  const handleExportExcel = useCallback(() => {
    exportCommission(
      { branch_id: selectedBranchId ?? undefined, format: "excel" },
      {
        onSuccess: (data) => {
          const url = data.file_url || data.url
          if (url) {
            window.open(url, "_blank")
            return
          }
          toast.error("Không tìm thấy link file Excel.")
        },
      },
    )
  }, [exportCommission, selectedBranchId])

  const defaultQuickCommissionEmployees = useMemo(
    () =>
      selectedEmployee
        ? [
            {
              id: selectedEmployee.id,
              full_name: selectedEmployee.full_name,
              code: selectedEmployee.code,
              phone_number: selectedEmployee.phone_number,
              position_name: selectedEmployee.position_name,
            },
          ]
        : [],
    [selectedEmployee],
  )

  const getApiErrorMessage = useCallback((response: any, fallback: string) => {
    return (
      response?.message ||
      response?.error_message ||
      response?.response?.data?.message ||
      response?.response?.data?.errorMessage ||
      response?.response?.data?.title ||
      fallback
    )
  }, [])

  const isApiFailure = useCallback((response: any) => {
    if (!response) return true
    if (response instanceof Error) return true
    if (response?.isAxiosError) return true
    if (response?.response) return true
    if (response?.success === false || response?.is_success === false || response?.isSuccess === false) return true
    return false
  }, [])

  const handleQuickCommissionSave = useCallback(
    async (data: QuickCommissionModalSavePayload) => {
      const selectedEmployeeIds = Array.from(new Set(data.selectedEmployeeIds || []))
      const commissionSettings: ICommissionSettings = {
        consulting_commission: Number(data.commissionConfig.consulting || 0),
        consulting_commission_type: data.commissionUnits.consulting ?? UnitOfCommission.PERCENT,
        sales_commission: Number(data.commissionConfig.sales || 0),
        sales_commission_type: data.commissionUnits.sales ?? UnitOfCommission.PERCENT,
        service_commission: Number(data.commissionConfig.service || 0),
        service_commission_type: data.commissionUnits.service ?? UnitOfCommission.PERCENT,
        referral_commission: Number(data.commissionConfig.referral || 0),
        referral_commission_type: data.commissionUnits.referral ?? UnitOfCommission.PERCENT,
      }

      if (selectedEmployeeIds.length === 0) {
        throw new Error("Vui lòng chọn ít nhất một nhân viên.")
      }

      for (const item of data.selectedItems) {
        const existingGroupsResponse = await getByTargetType({
          target_type: item.type,
          target_id: item.id,
        })

        if (isApiFailure(existingGroupsResponse)) {
          throw new Error(getApiErrorMessage(existingGroupsResponse, "Không thể tải cấu hình hoa hồng hiện có."))
        }

        const existingGroup = Array.isArray(existingGroupsResponse)
          ? existingGroupsResponse.find((group) =>
              item.type === CommissionTargetType.Service ? group.service_id === item.id : group.product_id === item.id,
            )
          : null

        if (!existingGroup?.id) {
          const createResponse = await createCommissionGroup({
            ...commissionSettings,
            name: item.name,
            description: "",
            target_type: item.type,
            service_id: item.type === CommissionTargetType.Service ? item.id : undefined,
            product_id: item.type === CommissionTargetType.Product ? item.id : undefined,
            employee_ids: selectedEmployeeIds,
          })

          if (isApiFailure(createResponse) || !createResponse?.id) {
            throw new Error(getApiErrorMessage(createResponse, `Không thể tạo cấu hình cho ${item.name}.`))
          }

          continue
        }

        const existingEmployeeIds = existingGroup.employees?.map((employee) => employee.employee_id) || []
        const mergedEmployeeIds = Array.from(new Set([...existingEmployeeIds, ...selectedEmployeeIds]))

        if (mergedEmployeeIds.length !== existingEmployeeIds.length) {
          const updateGroupResponse = await updateGroupInfo({
            id: existingGroup.id,
            name: existingGroup.name || item.name,
            description: existingGroup.description || "",
            target_type: existingGroup.target_type,
            service_id: existingGroup.service_id,
            product_id: existingGroup.product_id,
            employee_ids: mergedEmployeeIds,
          })

          if (isApiFailure(updateGroupResponse)) {
            throw new Error(getApiErrorMessage(updateGroupResponse, `Không thể thêm nhân viên vào ${item.name}.`))
          }
        }

        const employeeUpdateResponses = await Promise.all(
          selectedEmployeeIds.map((employeeId) =>
            updateEmployeeCommission({
              ...commissionSettings,
              employeeId,
              groupId: existingGroup.id,
            }),
          ),
        )

        const failedEmployeeUpdate = employeeUpdateResponses.find((response) => isApiFailure(response))
        if (failedEmployeeUpdate) {
          throw new Error(getApiErrorMessage(failedEmployeeUpdate, `Không thể cập nhật hoa hồng cho ${item.name}.`))
        }
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["commission-group-list"] }),
        queryClient.invalidateQueries({ queryKey: ["employee-commission-settings"] }),
      ])

      toast.success(
        `Đã cập nhật hoa hồng cho ${data.selectedItems.length} mục và ${selectedEmployeeIds.length} nhân viên.`,
      )
    },
    [getApiErrorMessage, isApiFailure],
  )

  const handleGroupSettings = useCallback((group: ICommissionGroupResponse) => {
    setSelectedCommissionGroup(group)
    setSelectedEmployeeForEdit(null)
    setShowGroupModal(true)
  }, [])

  const handleEmployeeEdit = useCallback((employee: IEmployeeCommission, group: ICommissionGroupResponse) => {
    setSelectedEmployeeForEdit(employee)
    setSelectedCommissionGroup(group)
    setShowGroupModal(true)
  }, [])

  const handleAddEmployees = useCallback((group: ICommissionGroupResponse) => {
    setSelectedCommissionGroup(group)
    setShowAddEmployeeModal(true)
  }, [])

  const handleDeleteGroup = useCallback((groupId: number, groupName: string) => {
    setGroupToDelete({ id: groupId, name: groupName })
    setShowDeleteGroupDialog(true)
  }, [])

  const confirmDeleteGroup = async () => {
    if (!groupToDelete) return

    try {
      await deleteGroupMutation.mutateAsync(groupToDelete.id)
      toast.success(`Đã xóa nhóm ${groupToDelete.name}`)
      setShowDeleteGroupDialog(false)
      setGroupToDelete(null)
    } catch (error) {
      toast.error("Có lỗi xảy ra khi xóa nhóm")
    }
  }

  return (
    <>
      <div className="flex h-[calc(100vh-4rem)] bg-slate-50">
        {/* Left Sidebar - Employee Selection */}
        <div className="w-60 bg-white border-r border-slate-200 flex flex-col shadow-sm">
          <div className="p-3 border-b border-slate-200 bg-slate-50">
            <div className="flex items-center gap-2.5 mb-2.5">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center">
                <Users className="w-4 h-4 text-white" />
              </div>
              <h3 className="text-sm font-bold text-slate-800">Nhân viên</h3>
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Tìm kiếm..."
                className="pl-9 h-9 text-sm border-slate-200 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-100 transition-all rounded-lg"
                value={sidebarSearch}
                onChange={(e) => setSidebarSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2.5 space-y-2 custom-scrollbar">
            {employees.length > 0 ? (
              employees.map((employee) => (
                <div
                  key={employee.id}
                  onClick={() => setSelectedEmployeeId(employee.id)}
                  className={`group flex items-center gap-2.5 p-2.5 rounded-lg cursor-pointer transition-all ${selectedEmployeeId === employee.id
                    ? "bg-gradient-to-r from-cyan-500 to-blue-600 shadow-md"
                    : "bg-white hover:bg-slate-50 border border-slate-200 hover:border-cyan-300 hover:shadow-sm"
                    }`}
                >
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center text-xs font-bold ${selectedEmployeeId === employee.id ? "bg-white/20 text-white" : "bg-slate-100 text-slate-700"
                      }`}
                  >
                    {employee.full_name.substring(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p
                      className={`text-sm font-semibold truncate ${selectedEmployeeId === employee.id ? "text-white" : "text-slate-900"
                        }`}
                    >
                      {employee.full_name}
                    </p>
                    <p
                      className={`text-xs truncate ${selectedEmployeeId === employee.id ? "text-white/80" : "text-slate-500"
                        }`}
                    >
                      {employee.code}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-slate-400">
                <Users className="w-10 h-10 text-slate-300 mb-2" />
                <p className="text-sm">Không tìm thấy</p>
              </div>
            )}
          </div>
        </div>

        {/* Main Content - Commission Table */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="h-15 border-b border-slate-200 px-5 flex items-center justify-between bg-white shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-md shadow-cyan-500/20">
                <Users className="w-4.5 h-4.5 text-white" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {selectedEmployee ? selectedEmployee.full_name : "Cấu hình hoa hồng"}
                </h2>
                {selectedEmployee && (
                  <p className="text-xs text-slate-500">
                    {selectedEmployee.position_name || "Nhân viên"} • {selectedEmployee.code}
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                asChild
                variant="outline"
                size="sm"
                className="h-9 px-4 text-sm font-medium border-slate-200 hover:border-cyan-400 hover:bg-cyan-50 hover:text-cyan-700 transition-all rounded-lg bg-transparent"
              >
                <Link href="/employee-commission/report">
                  <BarChart3 className="w-4 h-4 mr-2" />
                  Báo cáo hoa hồng
                </Link>
              </Button>
              <Button
                size="sm"
                onClick={() => setShowQuickModal(true)}
                className="h-9 px-4 text-sm font-medium rounded-lg bg-cyan-600 hover:bg-cyan-700"
              >
                <Settings className="w-4 h-4 mr-2" />
                Cấu hình nhanh
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportExcel}
                disabled={isExportingCommission}
                className="h-9 px-4 text-sm font-medium border-slate-200 hover:border-cyan-400 hover:bg-cyan-50 hover:text-cyan-700 transition-all rounded-lg bg-transparent"
              >
                <FileDown className="w-4 h-4 mr-2" />
                Xuất Excel
              </Button>
            </div>
          </div>

          <div className="px-5 py-2.5 bg-white border-b border-slate-200">
            <div className="inline-flex p-1 bg-slate-100 rounded-lg gap-1">
              <button
                onClick={() => setActiveTab(CommissionTargetType.Service)}
                className={`px-5 py-1.5 text-sm font-semibold rounded-md transition-all ${activeTab === CommissionTargetType.Service
                  ? "bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md"
                  : "text-slate-600 hover:text-slate-900 hover:bg-white"
                  }`}
              >
                Dịch vụ
              </button>
              <button
                onClick={() => setActiveTab(CommissionTargetType.Product)}
                className={`px-5 py-1.5 text-sm font-semibold rounded-md transition-all ${activeTab === CommissionTargetType.Product
                  ? "bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md"
                  : "text-slate-600 hover:text-slate-900 hover:bg-white"
                  }`}
              >
                Sản phẩm
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto custom-scrollbar bg-slate-50">
            {!selectedEmployeeId ? (
              <div className="flex flex-col items-center justify-center h-full">
                <div className="w-20 h-20 rounded-xl bg-slate-100 flex items-center justify-center mb-4 shadow-sm">
                  <Users className="w-10 h-10 text-slate-400" />
                </div>
                <p className="text-base font-bold text-slate-700 mb-1">Chọn nhân viên</p>
                <p className="text-sm text-slate-500">Chọn nhân viên từ danh sách bên trái</p>
              </div>
            ) : isLoadingEmployeeCommission ? (
              <div className="flex flex-col items-center justify-center h-full">
                <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center mb-3 animate-pulse shadow-md">
                  <div className="w-8 h-8 border-3 border-white/30 border-t-white rounded-full animate-spin" />
                </div>
                <p className="text-sm font-medium text-slate-600">Đang tải...</p>
              </div>
            ) : employeeCommissionList.length > 0 ? (
              <div className="h-full p-3">
                <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden h-full flex flex-col">
                  <div className="overflow-auto flex-1 custom-scrollbar">
                    <table className="w-full">
                      <thead className="sticky top-0 z-10">
                        <tr className="bg-slate-50 border-b-2 border-slate-200">
                          <th className="px-4 py-3 text-left text-xs font-bold text-slate-700 uppercase tracking-wide">
                            {activeTab === CommissionTargetType.Service ? "Dịch vụ" : "Sản phẩm"}
                          </th>
                          <th className="px-4 py-3 text-center text-xs font-bold text-emerald-700 uppercase tracking-wide w-36">
                            <div className="flex items-center justify-center gap-1.5">
                              <div className="w-5 h-5 rounded bg-emerald-500 flex items-center justify-center shadow-sm">
                                <span className="text-white text-[9px] font-bold">TV</span>
                              </div>
                              Tư vấn
                            </div>
                          </th>
                          <th className="px-4 py-3 text-center text-xs font-bold text-rose-700 uppercase tracking-wide w-36">
                            <div className="flex items-center justify-center gap-1.5">
                              <div className="w-5 h-5 rounded bg-rose-500 flex items-center justify-center shadow-sm">
                                <span className="text-white text-[9px] font-bold">BH</span>
                              </div>
                              Bán hàng
                            </div>
                          </th>
                          <th className="px-4 py-3 text-center text-xs font-bold text-blue-700 uppercase tracking-wide w-36">
                            <div className="flex items-center justify-center gap-1.5">
                              <div className="w-5 h-5 rounded bg-blue-500 flex items-center justify-center shadow-sm">
                                <span className="text-white text-[9px] font-bold">DV</span>
                              </div>
                              Làm dịch vụ
                            </div>
                          </th>
                          <th className="px-4 py-3 text-center text-xs font-bold text-purple-700 uppercase tracking-wide w-36">
                            <div className="flex items-center justify-center gap-1.5">
                              <div className="w-5 h-5 rounded bg-purple-500 flex items-center justify-center shadow-sm">
                                <span className="text-white text-[9px] font-bold">GT</span>
                              </div>
                              Giới thiệu
                            </div>
                          </th>
                          <th className="px-4 py-3 text-center text-xs font-bold text-slate-700 uppercase tracking-wide w-16"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {employeeCommissionList.map((group, index) => (
                          <tr key={group.rowKey || `${group.id || "group"}-${index}`} className="group hover:bg-slate-50 transition-colors">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${activeTab === CommissionTargetType.Service
                                    ? "bg-blue-100 text-blue-700"
                                    : "bg-orange-100 text-orange-700"
                                    }`}
                                >
                                  {activeTab === CommissionTargetType.Service ? "DV" : "SP"}
                                </span>
                                <span className="text-sm font-semibold text-slate-900 truncate">
                                  {group.service_name || group.product_name || group.name}
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <div className="inline-flex min-w-[88px] items-baseline justify-center gap-1 px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200">
                                <span className="text-sm font-bold text-emerald-700">
                                  {group.empCommission?.commission_settings.consulting_commission_type ===
                                    UnitOfCommission.VND
                                    ? formatCurrencyVND(
                                      group.empCommission?.commission_settings.consulting_commission || 0,
                                    )
                                    : group.empCommission?.commission_settings.consulting_commission}
                                </span>
                                {group.empCommission?.commission_settings.consulting_commission_type ===
                                  UnitOfCommission.PERCENT && (
                                    <span className="text-xs font-semibold text-emerald-600">%</span>
                                  )}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <div className="inline-flex min-w-[88px] items-baseline justify-center gap-1 px-2.5 py-1 rounded-md bg-rose-50 border border-rose-200">
                                <span className="text-sm font-bold text-rose-700">
                                  {group.empCommission?.commission_settings.sales_commission_type ===
                                    UnitOfCommission.VND
                                    ? formatCurrencyVND(group.empCommission?.commission_settings.sales_commission || 0)
                                    : group.empCommission?.commission_settings.sales_commission}
                                </span>
                                {group.empCommission?.commission_settings.sales_commission_type ===
                                  UnitOfCommission.PERCENT && (
                                    <span className="text-xs font-semibold text-rose-600">%</span>
                                  )}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <div className="inline-flex min-w-[88px] items-baseline justify-center gap-1 px-2.5 py-1 rounded-md bg-blue-50 border border-blue-200">
                                <span className="text-sm font-bold text-blue-700">
                                  {group.empCommission?.commission_settings.service_commission_type ===
                                    UnitOfCommission.VND
                                    ? formatCurrencyVND(
                                      group.empCommission?.commission_settings.service_commission || 0,
                                    )
                                    : group.empCommission?.commission_settings.service_commission}
                                </span>
                                {group.empCommission?.commission_settings.service_commission_type ===
                                  UnitOfCommission.PERCENT && (
                                    <span className="text-xs font-semibold text-blue-600">%</span>
                                  )}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <div className="inline-flex min-w-[88px] items-baseline justify-center gap-1 px-2.5 py-1 rounded-md bg-purple-50 border border-purple-200">
                                <span className="text-sm font-bold text-purple-700">
                                  {group.empCommission?.commission_settings.referral_commission_type ===
                                    UnitOfCommission.VND
                                    ? formatCurrencyVND(
                                      group.empCommission?.commission_settings.referral_commission || 0,
                                    )
                                    : group.empCommission?.commission_settings.referral_commission}
                                </span>
                                {group.empCommission?.commission_settings.referral_commission_type ===
                                  UnitOfCommission.PERCENT && (
                                    <span className="text-xs font-semibold text-purple-600">%</span>
                                  )}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0 rounded-lg border border-slate-200 text-slate-500 hover:bg-cyan-50 hover:text-cyan-600 transition-all opacity-100"
                                onClick={() => group.empCommission && handleEmployeeEdit(group.empCommission, group)}
                              >
                                <Settings className="w-4 h-4" />
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full">
                <div className="w-20 h-20 rounded-xl bg-slate-100 flex items-center justify-center mb-4 shadow-sm">
                  <Users className="w-10 h-10 text-slate-400" />
                </div>
                <p className="text-base font-bold text-slate-700 mb-1">Không có dữ liệu</p>
                <p className="text-sm text-slate-500">
                  Chưa có {activeTab === CommissionTargetType.Service ? "dịch vụ" : "sản phẩm"} nào trong hệ thống
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 10px;
          height: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #f1f5f9;
          border-radius: 5px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: linear-gradient(to bottom, #cbd5e1, #94a3b8);
          border-radius: 5px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: linear-gradient(to bottom, #94a3b8, #64748b);
        }
      `}</style>

      {/* Modals */}
      {showQuickModal && (
        <QuickCommissionModal
          open={showQuickModal}
          onOpenChange={setShowQuickModal}
          defaultSelectedEmployees={defaultQuickCommissionEmployees}
          onSave={handleQuickCommissionSave}
        />
      )}
      {showAdvancedModal && (
        <AdvancedCommissionModal open={showAdvancedModal} onOpenChange={setShowAdvancedModal} onSave={() => { }} />
      )}
      {showGroupModal && selectedCommissionGroup && (
        <GroupCommissionModal
          open={showGroupModal}
          onOpenChange={setShowGroupModal}
          group={selectedCommissionGroup}
          employee={selectedEmployeeForEdit ?? undefined}
        />
      )}
      {showAddEmployeeModal && selectedCommissionGroup && (
        <AddEmployeeModal
          open={showAddEmployeeModal}
          onOpenChange={setShowAddEmployeeModal}
          commissionGroup={selectedCommissionGroup}
        />
      )}
      {showAddGroupModal && (
        <AddEmployeeGroupModal
          open={showAddGroupModal}
          onOpenChange={setShowAddGroupModal}
          target={activeTab}
          service={selectedService}
          product={selectedProduct}
        />
      )}

      <AlertDialog open={showDeleteGroupDialog} onOpenChange={setShowDeleteGroupDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận xóa nhóm</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc chắn muốn xóa nhóm <strong>{groupToDelete?.name}</strong>? Hành động này không thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteGroup} className="bg-red-600 hover:bg-red-700">
              Xóa nhóm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
