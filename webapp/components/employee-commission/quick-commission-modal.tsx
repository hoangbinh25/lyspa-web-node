"use client"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import type { IEmployeeListItem, IEmployeeSearchParams } from "@/lib/api/employee"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { UnitOfCommission } from "@/lib/api/employee-commission"
import type { IProductListQuery } from "@/lib/api/product"
import type { IServiceListQuery } from "@/lib/api/service"
import { CommissionTargetType } from "@/lib/types/enum"
import { useGetListEmployee } from "@/queries/employee"
import { useGetListProduct } from "@/queries/product"
import { useGetServiceList } from "@/queries/service"
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  DollarSign,
  HandPlatter,
  MessageCircleHeart,
  Package,
  Percent,
  Search,
  Settings,
  Sparkles,
  Users,
} from "lucide-react"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import { CommissionInput } from "./commission-input"

interface QuickCommissionModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultSelectedEmployees?: QuickCommissionSelectedEmployee[]
  onSave?: (data: QuickCommissionModalSavePayload) => Promise<void> | void
}

export interface QuickCommissionTargetItem {
  id: number
  name: string
  type: CommissionTargetType
  groupName?: string
}

export interface QuickCommissionSelectedEmployee {
  id: number
  full_name: string
  code: string | null
  phone_number: string
  position_name: string
}

export interface QuickCommissionModalSavePayload {
  selectedItems: QuickCommissionTargetItem[]
  selectedEmployees: QuickCommissionSelectedEmployee[]
  selectedEmployeeIds: number[]
  commissionConfig: {
    consulting: number
    sales: number
    service: number
    referral: number
  }
  commissionUnits: {
    consulting: UnitOfCommission
    sales: UnitOfCommission
    service: UnitOfCommission
    referral: UnitOfCommission
  }
}

export function QuickCommissionModal({
  open,
  onOpenChange,
  defaultSelectedEmployees = [],
  onSave,
}: QuickCommissionModalProps) {
  const [currentStep, setCurrentStep] = useState(1)
  const [selectedItems, setSelectedItems] = useState<QuickCommissionTargetItem[]>([])
  const [selectedEmployees, setSelectedEmployees] = useState<QuickCommissionSelectedEmployee[]>(defaultSelectedEmployees)
  const [isSaving, setIsSaving] = useState(false)

  const [commissionConfig, setCommissionConfig] = useState({
    consulting: 0,
    sales: 0,
    service: 0,
    referral: 0,
  })

  const [commissionUnits, setCommissionUnits] = useState({
    consulting: UnitOfCommission.PERCENT,
    sales: UnitOfCommission.PERCENT,
    service: UnitOfCommission.PERCENT,
    referral: UnitOfCommission.PERCENT,
  })

  const [serviceParams, setServiceParams] = useState<Partial<IServiceListQuery>>({})
  const [productParams, setProductParams] = useState<Partial<IProductListQuery>>({})
  const [employeeParams, setEmployeeParams] = useState<Partial<IEmployeeSearchParams>>({
    page_index: 1,
    page_size: 50,
  })

  const { data: productsData } = useGetListProduct(productParams)
  const products = productsData?.pages.flatMap((page) => page.items) || []

  const { data: servicesData } = useGetServiceList(serviceParams)
  const services = servicesData?.pages.flatMap((page) => page.items) || []

  const { data: employeesData } = useGetListEmployee(employeeParams)
  const employees =
    employeesData?.pages
      .flatMap((page) => page?.items || [])
      .filter((employee): employee is IEmployeeListItem => Boolean(employee?.id)) || []

  useEffect(() => {
    if (open) {
      setSelectedEmployees(defaultSelectedEmployees)
    }
  }, [defaultSelectedEmployees, open])

  const isSameItem = (left: QuickCommissionTargetItem, right: QuickCommissionTargetItem) =>
    left.id === right.id && left.type === right.type

  const isEmployeeSelected = (employeeId: number) => selectedEmployees.some((employee) => employee.id === employeeId)

  const toSelectedEmployee = (employee: IEmployeeListItem): QuickCommissionSelectedEmployee => ({
    id: employee.id,
    full_name: employee.full_name,
    code: employee.code,
    phone_number: employee.phone_number,
    position_name: employee.position_name,
  })

  const toggleItemSelection = (item: QuickCommissionTargetItem) => {
    const isSelected = selectedItems.some((selectedItem) => isSameItem(selectedItem, item))
    if (isSelected) {
      setSelectedItems(selectedItems.filter((selectedItem) => !isSameItem(selectedItem, item)))
    } else {
      setSelectedItems([...selectedItems, item])
    }
  }

  const selectAllServices = () => {
    const serviceItems: QuickCommissionTargetItem[] = services.map((s) => ({
      id: s.id,
      name: s.name,
      type: CommissionTargetType.Service,
      groupName: s.service_type_name || "",
    }))

    // Remove existing services and add all services
    const nonServiceItems = selectedItems.filter((item) => item.type !== CommissionTargetType.Service)
    setSelectedItems([...nonServiceItems, ...serviceItems])
  }

  const deselectAllServices = () => {
    setSelectedItems(selectedItems.filter((item) => item.type !== CommissionTargetType.Service))
  }

  const selectAllProducts = () => {
    const productItems: QuickCommissionTargetItem[] = products.map((p) => ({
      id: p.id,
      name: p.product_name,
      type: CommissionTargetType.Product,
      groupName: p.product_group_name || "",
    }))

    // Remove existing products and add all products
    const nonProductItems = selectedItems.filter((item) => item.type !== CommissionTargetType.Product)
    setSelectedItems([...nonProductItems, ...productItems])
  }

  const deselectAllProducts = () => {
    setSelectedItems(selectedItems.filter((item) => item.type !== CommissionTargetType.Product))
  }

  const areAllServicesSelected = () => {
    if (services.length === 0) return false
    return services.every((s) =>
      selectedItems.some((item) => item.id === s.id && item.type === CommissionTargetType.Service),
    )
  }

  const areAllProductsSelected = () => {
    if (products.length === 0) return false
    return products.every((p) =>
      selectedItems.some((item) => item.id === p.id && item.type === CommissionTargetType.Product),
    )
  }

  const toggleEmployeeSelection = (employee: IEmployeeListItem) => {
    if (isEmployeeSelected(employee.id)) {
      setSelectedEmployees(selectedEmployees.filter((selectedEmployee) => selectedEmployee.id !== employee.id))
      return
    }

    setSelectedEmployees([...selectedEmployees, toSelectedEmployee(employee)])
  }

  const selectAllEmployees = () => {
    const selectedIds = new Set(selectedEmployees.map((employee) => employee.id))
    const employeesToAdd = employees
      .filter((employee) => !selectedIds.has(employee.id))
      .map((employee) => toSelectedEmployee(employee))

    setSelectedEmployees([...selectedEmployees, ...employeesToAdd])
  }

  const deselectAllEmployees = () => {
    const visibleEmployeeIds = new Set(employees.map((employee) => employee.id))
    setSelectedEmployees(selectedEmployees.filter((employee) => !visibleEmployeeIds.has(employee.id)))
  }

  const selectedVisibleEmployeeCount = employees.filter((employee) => isEmployeeSelected(employee.id)).length

  const areAllEmployeesSelected = () => {
    if (employees.length === 0) return false
    return selectedVisibleEmployeeCount === employees.length
  }

  const employeeSelectAllState =
    employees.length === 0
      ? false
      : selectedVisibleEmployeeCount === 0
        ? false
        : areAllEmployeesSelected()
          ? true
          : "indeterminate"

  const resetForm = () => {
    setSelectedItems([])
    setSelectedEmployees(defaultSelectedEmployees)
    setCommissionConfig({
      consulting: 0,
      sales: 0,
      service: 0,
      referral: 0,
    })
    setCommissionUnits({
      consulting: UnitOfCommission.PERCENT,
      sales: UnitOfCommission.PERCENT,
      service: UnitOfCommission.PERCENT,
      referral: UnitOfCommission.PERCENT,
    })
    setCurrentStep(1)
  }

  const handleSave = async () => {
    // Validate that at least one item is selected
    if (selectedItems.length === 0) {
      alert("Vui lòng chọn ít nhất một dịch vụ hoặc sản phẩm")
      return
    }

    if (selectedEmployees.length === 0) {
      alert("Vui lòng chọn ít nhất một nhân viên")
      return
    }

    // Validate commission values
    const validateCommission = (value: number, unit: UnitOfCommission) => {
      if (unit === UnitOfCommission.PERCENT) {
        return value >= 0 && value <= 100
      }
      return value >= 0
    }

    const hasInvalidValues =
      !validateCommission(commissionConfig.consulting, commissionUnits.consulting) ||
      !validateCommission(commissionConfig.sales, commissionUnits.sales) ||
      !validateCommission(commissionConfig.service, commissionUnits.service) ||
      !validateCommission(commissionConfig.referral, commissionUnits.referral)

    if (hasInvalidValues) {
      alert("Giá trị hoa hồng không hợp lệ. Phần trăm phải từ 0-100%, tiền mặt phải >= 0")
      return
    }

    try {
      setIsSaving(true)
      await onSave?.({
        selectedItems,
        selectedEmployees,
        selectedEmployeeIds: selectedEmployees.map((employee) => employee.id),
        commissionConfig,
        commissionUnits,
      })
      resetForm()
      onOpenChange(false)
    } catch (error: any) {
      toast.error(error?.message || "Không thể lưu cấu hình nhanh.")
    } finally {
      setIsSaving(false)
    }
  }

  const goToNextStep = () => {
    if (currentStep === 1 && selectedItems.length === 0) {
      alert("Vui lòng chọn ít nhất một dịch vụ hoặc sản phẩm")
      return
    }

    if (currentStep === 1 && selectedEmployees.length === 0) {
      alert("Vui lòng chọn ít nhất một nhân viên")
      return
    }
    setCurrentStep(currentStep + 1)
  }

  const goToPreviousStep = () => {
    setCurrentStep(currentStep - 1)
  }

  const isItemSelected = (id: number, type: CommissionTargetType) =>
    selectedItems.some((item) => item.id === id && item.type === type)

  const SelectableItemList = ({
    items,
    type,
  }: {
    items: QuickCommissionTargetItem[]
    type: CommissionTargetType
  }) => (
    <div className="space-y-1.5">
      {items.map((item) => {
        const selected = isItemSelected(item.id, item.type)
        return (
          <div
            key={`${item.type}-${item.id}`}
            onClick={() => toggleItemSelection(item)}
            className={`flex items-center space-x-2 rounded-lg border px-2 py-1.5 cursor-pointer transition-all ${selected
              ? type === CommissionTargetType.Service
                ? "bg-cyan-50 border-cyan-400 shadow-sm"
                : "bg-purple-50 border-purple-400 shadow-sm"
              : "bg-white border-slate-200 hover:border-slate-300 hover:shadow-sm"
              }`}
          >
            <Checkbox checked={selected} onCheckedChange={() => toggleItemSelection(item)} />
            <div
              className={`h-7 w-7 bg-gradient-to-br ${type === CommissionTargetType.Service ? "from-cyan-400 to-cyan-600" : "from-purple-400 to-purple-600"
                } rounded-md flex items-center justify-center text-white text-[10px] font-bold shadow-sm`}
            >
              {item.name.substring(0, 2).toUpperCase()}
            </div>
            <div className="flex items-center w-full justify-between gap-2">
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className={`line-clamp-1 text-[12px] font-medium leading-4.5 flex-1 ${selected ? "text-slate-900" : "text-slate-700"}`}>
                  {item.name}
                </span>
                {!!item.groupName && <span className="line-clamp-1 text-[10px] leading-4 text-slate-500">{item.groupName}</span>}
              </div>
              {selected && (
                <CheckCircle2
                  className={`h-3.5 w-3.5 shrink-0 ${type === CommissionTargetType.Service ? "text-cyan-600" : "text-purple-600"}`}
                />
              )}
            </div>
          </div>
        )
      })}

      {items.length === 0 && (
        <div className="flex items-center justify-center flex-1">
          <span className="text-slate-500">Không tìm thấy dịch vụ/sản phẩm</span>
        </div>
      )}
    </div>
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange} >
      <DialogContent showCloseButton={false} className="w-[min(60vw,1000px)] !max-w-[min(60vw,1000px)] h-[92vh] overflow-hidden flex flex-col p-0">
        <DialogHeader className="space-y-2 border-b px-4 py-4 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="h-9 w-9 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-lg flex items-center justify-center shadow-md">
                <Settings className="h-4.5 w-4.5 text-white" />
              </div>
              <div>
                <DialogTitle className="text-lg font-bold leading-none">Cài đặt nhanh hoa hồng</DialogTitle>
                <p className="mt-1 text-[11px] text-slate-500">
                  {currentStep === 1 ? "Chọn hạng mục và nhân viên" : "Cấu hình tỷ lệ hoa hồng"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <div
                className={`flex h-6.5 w-6.5 items-center justify-center rounded-full text-[11px] font-bold ${currentStep === 1 ? "bg-blue-600 text-white" : "bg-green-500 text-white"
                  }`}
              >
                {currentStep === 1 ? "1" : <CheckCircle2 className="h-3.5 w-3.5" />}
              </div>
              <div className={`h-0.5 w-6 ${currentStep === 2 ? "bg-blue-600" : "bg-slate-300"}`} />
              <div
                className={`flex h-6.5 w-6.5 items-center justify-center rounded-full text-[11px] font-bold ${currentStep === 2 ? "bg-blue-600 text-white" : "bg-slate-300 text-slate-600"
                  }`}
              >
                2
              </div>
            </div>
          </div>
        </DialogHeader>

        {currentStep === 1 && (
          <div className="flex-1 overflow-hidden flex flex-col px-4 pb-4 min-h-0">
            <Alert className="mb-2 border-blue-200 bg-blue-50 px-3 py-2">
              <AlertCircle className="h-3.5 w-3.5 text-blue-600" />
              <AlertDescription className="ml-1.5 text-[11px] text-blue-800">
                Chọn các dịch vụ, sản phẩm và nhân viên cần áp dụng cấu hình hoa hồng
              </AlertDescription>
            </Alert>

            <div className="grid flex-1 min-h-0 gap-3 lg:grid-cols-[minmax(0,1.45fr)_minmax(320px,0.55fr)]">
              <Tabs defaultValue="services" className="flex flex-col overflow-hidden min-h-0 rounded-lg border border-slate-200 bg-white p-3">
                <TabsList className="mb-2 grid h-8 w-full grid-cols-2">
                  <TabsTrigger value="services" className="flex items-center gap-1 text-xs">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Dịch vụ ({services.length})</span>
                  </TabsTrigger>
                  <TabsTrigger value="products" className="flex items-center gap-1 text-xs">
                    <Package className="h-3.5 w-3.5" />
                    <span>Sản phẩm ({products.length})</span>
                  </TabsTrigger>
                </TabsList>

                <TabsContent
                  value="services"
                  className="flex-1 overflow-hidden flex flex-col mt-0 data-[state=active]:flex min-h-0"
                >
                  <div className="mb-2 flex gap-1.5">
                    <div className="relative flex-1">
                      <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <Input
                        placeholder="Tìm kiếm dịch vụ..."
                        onChange={(e) =>
                          setServiceParams({
                            ...serviceParams,
                            text_search: e.target.value,
                          })
                        }
                        className="h-9 pl-8 text-sm"
                      />
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={areAllServicesSelected() ? deselectAllServices : selectAllServices}
                      disabled={services.length === 0}
                      className="h-9 px-3 whitespace-nowrap bg-transparent text-xs"
                    >
                      <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                      {areAllServicesSelected() ? "Bỏ chọn tất cả" : "Chọn tất cả"}
                    </Button>
                  </div>
                  <div className="flex-1 overflow-y-auto pr-1 min-h-0">
                    <SelectableItemList
                      items={services.map((s) => ({
                        id: s.id,
                        name: s.name,
                        type: CommissionTargetType.Service,
                        groupName: s.service_type_name || "",
                      }))}
                      type={CommissionTargetType.Service}
                    />
                  </div>
                </TabsContent>

                <TabsContent
                  value="products"
                  className="flex-1 overflow-hidden flex flex-col mt-0 data-[state=active]:flex min-h-0"
                >
                  <div className="mb-2 flex gap-1.5">
                    <div className="relative flex-1">
                      <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <Input
                        placeholder="Tìm kiếm sản phẩm..."
                        onChange={(e) =>
                          setProductParams({
                            ...productParams,
                            text_search: e.target.value,
                          })
                        }
                        className="h-9 pl-8 text-sm"
                      />
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={areAllProductsSelected() ? deselectAllProducts : selectAllProducts}
                      disabled={products.length === 0}
                      className="h-9 px-3 whitespace-nowrap bg-transparent text-xs"
                    >
                      <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                      {areAllProductsSelected() ? "Bỏ chọn tất cả" : "Chọn tất cả"}
                    </Button>
                  </div>
                  <div className="flex-1 overflow-y-auto pr-1 min-h-0">
                    <SelectableItemList
                      items={products.map((p) => ({
                        id: p.id,
                        name: p.product_name,
                        type: CommissionTargetType.Product,
                        groupName: p.product_group_name || "",
                      }))}
                      type={CommissionTargetType.Product}
                    />
                  </div>
                </TabsContent>
              </Tabs>

              <div className="flex min-h-0 flex-col rounded-lg border border-slate-200 bg-white p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">Nhân viên áp dụng</h3>
                    <p className="text-[11px] text-slate-500">{selectedEmployees.length} nhân viên đã chọn</p>
                  </div>
                  <div className="flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1.5">
                    <Checkbox
                      id="quick-commission-select-all-employees"
                      checked={employeeSelectAllState}
                      disabled={employees.length === 0}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          selectAllEmployees()
                          return
                        }
                        deselectAllEmployees()
                      }}
                    />
                    <label
                      htmlFor="quick-commission-select-all-employees"
                      className="cursor-pointer text-xs font-medium text-slate-700"
                    >
                      Chọn tất cả
                    </label>
                  </div>
                </div>

                <div className="relative mb-2">
                  <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <Input
                    placeholder="Tìm kiếm nhân viên..."
                    value={employeeParams.text_search || ""}
                    onChange={(e) =>
                      setEmployeeParams({
                        ...employeeParams,
                        page_index: 1,
                        text_search: e.target.value,
                      })
                    }
                    className="h-9 pl-8 text-sm"
                  />
                </div>

                <div className="flex-1 overflow-y-auto rounded-lg border border-slate-200 min-h-0">
                  {employees.length > 0 ? (
                    employees.map((employee) => {
                      const selected = isEmployeeSelected(employee.id)

                      return (
                        <div
                          key={employee.id}
                          onClick={() => toggleEmployeeSelection(employee)}
                          className={`flex items-center gap-2 border-b border-slate-100 px-3 py-2 last:border-b-0 cursor-pointer transition-colors ${selected ? "bg-orange-50" : "hover:bg-slate-50"
                            }`}
                        >
                          <Checkbox
                            checked={selected}
                            onCheckedChange={() => toggleEmployeeSelection(employee)}
                            onClick={(event) => event.stopPropagation()}
                            className="border-orange-300"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="truncate text-[13px] font-medium leading-5 text-slate-900">
                              {employee.full_name} - {`#${employee.code ?? "NV"}`}
                            </p>
                            <p className="mt-0.5 truncate text-[11px] leading-4 text-slate-500">
                              {employee.position_name} • {employee.phone_number}
                            </p>
                          </div>
                        </div>
                      )
                    })
                  ) : (
                    <div className="flex h-full min-h-32 items-center justify-center px-4 text-center">
                      <span className="text-xs text-slate-500">Không tìm thấy nhân viên</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {currentStep === 2 && (
          <div className="flex-1 overflow-hidden flex flex-col px-6 pb-6 min-h-0">
            <Alert className="bg-green-50 border-green-200 mb-3 py-2.5">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-xs text-green-800 ml-2">
                Áp dụng cho {selectedItems.length} hạng mục và {selectedEmployees.length} nhân viên đã chọn
              </AlertDescription>
            </Alert>

            <div className="grid grid-cols-2 gap-4 flex-1 overflow-hidden min-h-0">
              <div className="space-y-4 overflow-hidden">
                <div className="border border-slate-200 rounded-lg overflow-hidden bg-white flex flex-col min-h-0 max-h-[50%]">
                  <div className="bg-slate-50 px-4 py-2.5 border-b flex-shrink-0">
                    <h3 className="font-semibold text-sm text-slate-800">Hạng mục đã chọn ({selectedItems.length})</h3>
                  </div>
                  <div className="flex-1 overflow-y-auto p-3 min-h-0">
                    <div className="space-y-2">
                      {selectedItems.map((item) => (
                        <div
                          key={`${item.type}-${item.id}`}
                          className="flex items-center gap-2.5 p-2.5 bg-slate-50 rounded-lg border border-slate-200"
                        >
                          <div
                            className={`w-9 h-9 bg-gradient-to-br ${item.type === CommissionTargetType.Service
                              ? "from-cyan-400 to-cyan-600"
                              : "from-purple-400 to-purple-600"
                              } rounded-lg flex items-center justify-center text-white text-xs font-bold shadow-sm flex-shrink-0`}
                          >
                            {item.name.substring(0, 2).toUpperCase()}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-slate-900 truncate">{item.name}</p>
                            <p className="text-xs text-slate-500">
                              {item.type === CommissionTargetType.Service ? "Dịch vụ" : "Sản phẩm"}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="border border-slate-200 rounded-lg overflow-hidden bg-white flex flex-col min-h-0">
                  <div className="bg-slate-50 px-4 py-2.5 border-b flex-shrink-0">
                    <h3 className="font-semibold text-sm text-slate-800">Nhân viên áp dụng ({selectedEmployees.length})</h3>
                  </div>
                  <div className="flex-1 overflow-y-auto p-3 min-h-0">
                    <div className="space-y-2">
                      {selectedEmployees.map((employee) => (
                        <div
                          key={employee.id}
                          className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-2.5"
                        >
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-orange-400 to-orange-600 text-xs font-bold text-white shadow-sm">
                            {employee.full_name.substring(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-slate-900">{employee.full_name}</p>
                            <p className="truncate text-xs text-slate-500">
                              {employee.position_name} • {employee.code ?? "NV"}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="border border-blue-200 rounded-lg overflow-hidden bg-gradient-to-br from-blue-50/50 to-cyan-50/50 flex flex-col min-h-0">
                <div className="bg-gradient-to-r from-blue-500 to-cyan-600 px-4 py-2.5 border-b flex-shrink-0">
                  <div className="flex items-center gap-2">
                    <Percent className="w-4 h-4 text-white" />
                    <h3 className="font-semibold text-sm text-white">Cấu hình hoa hồng</h3>
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto p-4 min-h-0">
                  <div className="space-y-4">
                    <CommissionInput
                      label="Hoa hồng tư vấn"
                      icon={MessageCircleHeart}
                      value={commissionConfig.consulting}
                      onChange={(value) =>
                        setCommissionConfig({
                          ...commissionConfig,
                          consulting: value,
                        })
                      }
                      unit={commissionUnits.consulting}
                      onUnitChange={(unit) =>
                        setCommissionUnits({
                          ...commissionUnits,
                          consulting: unit,
                        })
                      }
                    />

                    <CommissionInput
                      label="Hoa hồng bán hàng"
                      icon={DollarSign}
                      value={commissionConfig.sales}
                      onChange={(value) =>
                        setCommissionConfig({
                          ...commissionConfig,
                          sales: value,
                        })
                      }
                      unit={commissionUnits.sales}
                      onUnitChange={(unit) =>
                        setCommissionUnits({
                          ...commissionUnits,
                          sales: unit,
                        })
                      }
                    />

                    <CommissionInput
                      label="Hoa hồng làm dịch vụ"
                      icon={HandPlatter}
                      value={commissionConfig.service}
                      onChange={(value) =>
                        setCommissionConfig({
                          ...commissionConfig,
                          service: value,
                        })
                      }
                      unit={commissionUnits.service}
                      onUnitChange={(unit) =>
                        setCommissionUnits({
                          ...commissionUnits,
                          service: unit,
                        })
                      }
                    />

                    <CommissionInput
                      label="Hoa hồng giới thiệu khách"
                      icon={Users}
                      value={commissionConfig.referral}
                      onChange={(value) =>
                        setCommissionConfig({
                          ...commissionConfig,
                          referral: value,
                        })
                      }
                      unit={commissionUnits.referral}
                      onUnitChange={(unit) =>
                        setCommissionUnits({
                          ...commissionUnits,
                          referral: unit,
                        })
                      }
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-slate-200 px-4 py-2.5 flex-shrink-0">
          <div className="text-[11px] text-slate-600">
            {currentStep === 1 ? (
              <span>
                Đã chọn: <span className="font-semibold text-blue-600">{selectedItems.length}</span> mục •{" "}
                <span className="font-semibold text-orange-600">{selectedEmployees.length}</span> nhân viên
              </span>
            ) : (
              <span>Bước 2/2</span>
            )}
          </div>
          <div className="flex gap-2">
            {currentStep === 2 && (
              <Button variant="outline" onClick={goToPreviousStep} className="h-8.5 px-3 text-sm bg-transparent">
                <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
                Quay lại
              </Button>
            )}
            {currentStep === 1 ? (
              <>
                <Button variant="outline" onClick={() => onOpenChange(false)} className="h-8.5 px-3 text-sm">
                  Hủy
                </Button>
                <Button
                  onClick={goToNextStep}
                  disabled={selectedItems.length === 0 || selectedEmployees.length === 0}
                  className="h-8.5 bg-gradient-to-r from-cyan-500 to-blue-600 px-3 text-sm hover:from-cyan-600 hover:to-blue-700"
                >
                  Tiếp theo
                  <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" onClick={() => onOpenChange(false)} className="h-8.5 px-3 text-sm">
                  Hủy
                </Button>
                <Button
                  onClick={handleSave}
                  disabled={isSaving}
                  className="h-8.5 bg-gradient-to-r from-green-500 to-emerald-600 px-3 text-sm hover:from-green-600 hover:to-emerald-700"
                >
                  <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                  {isSaving ? "Đang lưu..." : `Lưu (${selectedItems.length})`}
                </Button>
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
