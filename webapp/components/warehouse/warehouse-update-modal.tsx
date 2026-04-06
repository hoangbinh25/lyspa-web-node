"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Package,
  TrendingUp,
  Check,
  ChevronsUpDown,
  History,
  ArrowRight,
  ArrowDown,
  ArrowUp,
  Loader2,
} from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { useGetListProduct } from "@/queries/product"
import { useGetListEmployee } from "@/queries/employee"
import { useGetBranchList } from "@/queries/branches"
import { useCreateStock } from "@/queries/stock"
import { getListStockData, type IStockCreatePayload, type IStockGetList } from "@/lib/api/stock"
import type { IBranchDetailDto, IBranchListItem } from "@/lib/api/branch"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import { format } from "date-fns"
import { vi } from "date-fns/locale"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { NumberInput } from "../ui/number-input"
import { WarehouseHistoryModal } from "./warehouse-history-modal"

interface WarehouseUpdateModalProps {
  isOpen: boolean
  onClose: () => void
  selectedItem?: IStockGetList | null
  currentBranchId?: number
}

export function WarehouseUpdateModal({ isOpen, onClose, selectedItem, currentBranchId }: WarehouseUpdateModalProps) {
  const [productSearchOpen, setProductSearchOpen] = useState(false)
  const [employeeSearchOpen, setEmployeeSearchOpen] = useState(false)

  const [initialStock, setInitialStock] = useState(0)
  const [isStockLoading, setIsStockLoading] = useState(false)

  // State for the currently selected warehouse context in the modal
  // Defaults to the passed currentBranchId (or 0 for Main)
  const [selectedBranchId, setSelectedBranchId] = useState<number>(currentBranchId || 0)

  const [showHistoryModal, setShowHistoryModal] = useState(false)

  const createMutation = useCreateStock()

  const [formData, setFormData] = useState({
    productName: "",
    productId: null as number | null,
    branchId: undefined as number | undefined,
    destinationBranchId: null as number | null,
    remainingStock: "",
    exportedToSpa: "",
    exportedToBranch: "",
    unit: "",
    exporter: "",
    exporterId: null as number | null,
    exportDate: null as Date | null,
    soldProducts: "",
    giftProducts: "",
    spaUsedProducts: "",
    notes: "",
  })

  const { data: productsData } = useGetListProduct(
    {
      page_size: 50,
      text_search: "",
    },
    { enabled: isOpen },
  )
  const products = productsData?.pages.flatMap((page) => page.items) || []

  const { data: employeesData } = useGetListEmployee(
    {
      page_size: 50,
      text_search: "",
    },
    { enabled: isOpen },
  )
  const employees = employeesData?.pages.flatMap((page) => page.items) || []

  const { data: branchesData } = useGetBranchList(
    {
      page_size: 50,
    },
    { enabled: isOpen },
  )
  const branches: Array<IBranchListItem | IBranchDetailDto> =
    (branchesData?.pages ?? []).reduce<Array<IBranchListItem | IBranchDetailDto>>(
      (acc, page) => acc.concat(page.items as Array<IBranchListItem | IBranchDetailDto>),
      [],
    )
  const isUiBlocked = isStockLoading || createMutation.isPending
  const blockingMessage = createMutation.isPending ? "Đang cập nhật dữ liệu kho..." : "Đang tải tồn kho..."
  const sourceBranchName =
    selectedBranchId === 0
      ? "Kho tổng"
      : branches.find((branch) => branch.id === selectedBranchId)?.branch_name ||
      `Chi nhánh #${selectedBranchId}`

  // Update selectedBranchId when modal opens with a new context
  useEffect(() => {
    if (isOpen) {
      if (selectedItem) {
        // If editing an item, use its branch_id
        setSelectedBranchId(selectedItem.branch_id || 0)
      } else {
        // If creating new, use current context
        setSelectedBranchId(currentBranchId || 0)
      }
    }
  }, [isOpen, currentBranchId, selectedItem])

  useEffect(() => {
    if (isOpen) {
      if (selectedItem) {
        // Fill form with selected item data
        setFormData({
          productName: selectedItem.product_name || "",
          productId: selectedItem.product_id,
          branchId: selectedItem.branch_id || undefined,
          destinationBranchId: null,
          remainingStock: selectedItem.current_remain?.toString() || "0",
          exportedToSpa: "",
          exportedToBranch: "",
          unit: selectedItem.unit || "",
          exporter: selectedItem.employee_name || selectedItem.created_by || "",
          exporterId: selectedItem.employee_id ?? null,
          exportDate: selectedItem.created_date ? new Date(selectedItem.created_date) : null,
          soldProducts: "",
          giftProducts: "",
          spaUsedProducts: "",
          notes: "",
        })
        setInitialStock(selectedItem.current_remain || 0)
      } else {
        // Reset form for new entry
        setFormData({
          productName: "",
          productId: null,
          branchId: selectedBranchId === 0 ? undefined : selectedBranchId,
          destinationBranchId: null,
          remainingStock: "0",
          exportedToSpa: "",
          exportedToBranch: "",
          unit: "",
          exporter: "",
          exporterId: null,
          exportDate: null,
          soldProducts: "",
          giftProducts: "",
          spaUsedProducts: "",
          notes: "",
        })
        setInitialStock(0)
      }
    }
  }, [isOpen, selectedItem, selectedBranchId]) // Add selectedBranchId dependency to reset/update when switching warehouse

  // Helper to calculate stock based on inputs
  const calculateStock = (
    currentInitial: number,
    importQty: number,
    sold: number,
    gift: number,
    used: number,
    branch: number,
  ) => {
    return currentInitial + importQty - (sold + gift + used + branch)
  }

  // Helper to calculate import based on stock and other inputs
  const calculateImport = (
    targetStock: number,
    currentInitial: number,
    sold: number,
    gift: number,
    used: number,
    branch: number,
  ) => {
    // Stock = Initial + Import - Export
    // Import = Stock - Initial + Export
    return targetStock - currentInitial + (sold + gift + used + branch)
  }

  const handleInputChange = (field: string, value: string) => {
    const newFormData = { ...formData, [field]: value }
    const numValue = Number.parseInt(value) || 0

    if (field === "remainingStock") {
      // User edited Stock -> Update Import
      const newImport = calculateImport(
        numValue,
        initialStock,
        Number.parseInt(newFormData.soldProducts) || 0,
        Number.parseInt(newFormData.giftProducts) || 0,
        Number.parseInt(newFormData.spaUsedProducts) || 0,
        Number.parseInt(newFormData.exportedToBranch) || 0,
      )

      newFormData.exportedToSpa = newImport > 0 ? newImport.toString() : "0"
    } else {
      // User edited Import/Export -> Update Stock
      const importQty = field === "exportedToSpa" ? numValue : Number.parseInt(newFormData.exportedToSpa) || 0
      const sold = field === "soldProducts" ? numValue : Number.parseInt(newFormData.soldProducts) || 0
      const gift = field === "giftProducts" ? numValue : Number.parseInt(newFormData.giftProducts) || 0
      const used = field === "spaUsedProducts" ? numValue : Number.parseInt(newFormData.spaUsedProducts) || 0
      const branch = field === "exportedToBranch" ? numValue : Number.parseInt(newFormData.exportedToBranch) || 0

      const newStock = calculateStock(initialStock, importQty, sold, gift, used, branch)
      newFormData.remainingStock = newStock.toString()
    }

    setFormData(newFormData)
  }

  const handleProductSelect = async (product: any) => {
    setFormData({
      ...formData,
      productName: product.product_name,
      productId: product.id,
      unit: product.unit || formData.unit,
    })
    setProductSearchOpen(false)

    // Trigger data fetch for the selected product in the CURRENTLY SELECTED warehouse
    await fetchStockForProduct(product.id, selectedBranchId)
  }

  // Extracted function to fetch stock, useful when changing warehouse or product
  const fetchStockForProduct = async (prodId: number, branchId: number) => {
    setIsStockLoading(true)
    try {
      const stockResponse = await getListStockData({
        text_search: "",
        page_size: 20,
        branch_id: branchId,
      })
      // Find stock item that matches product ID AND current branch context
      const existingStock = stockResponse.items?.find((item) => {
        const matchesProduct = item.product_id === prodId
        // Strict branch check:
        const matchesBranch = branchId !== 0
          ? item.branch_id === branchId
          : !item.branch_id // Main warehouse items usually have null/0 branch_id

        return matchesProduct && matchesBranch
      })

      if (existingStock) {
        setInitialStock(existingStock.current_remain || 0)

        setFormData((prev) => ({
          ...prev,
          destinationBranchId:
            prev.destinationBranchId === branchId ? null : prev.destinationBranchId,
          remainingStock: existingStock.current_remain?.toString() || "0",
          exportedToSpa: "",
          exportedToBranch: "",
          soldProducts: "",
          giftProducts: "",
          spaUsedProducts: "",
          notes: "",
        }))
      } else {
        setInitialStock(0)
        setFormData((prev) => ({
          ...prev,
          destinationBranchId:
            prev.destinationBranchId === branchId ? null : prev.destinationBranchId,
          remainingStock: "0",
          exportedToSpa: "0",
          exportedToBranch: "0",
          soldProducts: "0",
          giftProducts: "0",
          spaUsedProducts: "0",
          notes: ""
        }))
      }
    } catch (error) {
      console.error("Error checking existing stock:", error)
      setInitialStock(0)
      setFormData((prev) => ({
        ...prev,
        remainingStock: "0",
        exportedToSpa: "0",
        exportedToBranch: "0",
        soldProducts: "0",
        giftProducts: "0",
        spaUsedProducts: "0",
      }))
      toast.error("Không tải được tồn kho hiện tại", {
        description: error instanceof Error ? error.message : "Vui lòng thử lại sau",
      })
    } finally {
      setIsStockLoading(false)
    }
  }

  const handleWarehouseChange = (value: string) => {
    const newBranchId = Number.parseInt(value)
    setSelectedBranchId(newBranchId)
    setFormData((prev) => ({
      ...prev,
      branchId: newBranchId === 0 ? undefined : newBranchId,
      destinationBranchId:
        prev.destinationBranchId === newBranchId ? null : prev.destinationBranchId,
    }))
  }

  // Effect to refetch when branch changes if product is selected
  useEffect(() => {
    if (formData.productId) {
      fetchStockForProduct(formData.productId, selectedBranchId)
    }
  }, [selectedBranchId]) // When branch changes, refetch


  const handleSave = async () => {
    if (isUiBlocked) {
      return
    }

    if (!formData.productId) {
      toast.error("Vui lòng chọn sản phẩm")
      return
    }

    try {
      const transferQty = Number.parseInt(formData.exportedToBranch) || 0
      const sourceBranchId = selectedBranchId === 0 ? null : selectedBranchId
      const destinationBranchName =
        formData.destinationBranchId === 0
          ? "Kho tổng"
          : formData.destinationBranchId
            ? branches.find((branch) => branch.id === formData.destinationBranchId)?.branch_name ||
            `Chi nhánh #${formData.destinationBranchId}`
            : null
      const baseNote = formData.notes.trim() || undefined
      const sourceNote =
        transferQty > 0 && destinationBranchName
          ? [baseNote, `Chuyển đến: ${destinationBranchName}`]
            .filter(Boolean)
            .join(" | ")
          : baseNote
      const destinationNote =
        transferQty > 0
          ? [baseNote, `Nhập từ: ${sourceBranchName}`]
            .filter(Boolean)
            .join(" | ")
          : baseNote

      if (transferQty > 0 && formData.destinationBranchId === null) {
        toast.error("Vui lòng chọn kho đích")
        return
      }

      if (transferQty > 0 && formData.destinationBranchId === selectedBranchId) {
        toast.error("Kho nguồn và kho đích không được trùng nhau")
        return
      }

      const sourcePayload: IStockCreatePayload = {
        product_id: formData.productId,
        branch_id: sourceBranchId,
        employee_id: formData.exporterId ?? undefined,
        qty_receive: Number.parseInt(formData.exportedToSpa) || 0,
        qty_sale: Number.parseInt(formData.soldProducts) || 0,
        qty_gift: Number.parseInt(formData.giftProducts) || 0,
        qty_use: Number.parseInt(formData.spaUsedProducts) || 0,
        ...(transferQty > 0
          ? { qty_transfer_to_branch: transferQty }
          : {}),
        ...(transferQty > 0 && formData.destinationBranchId !== null
          ? {
              transfer_to_branch_id:
                formData.destinationBranchId === 0 ? 0 : formData.destinationBranchId,
            }
          : {}),
        note: sourceNote,
      }

      const payloads: IStockCreatePayload[] = [sourcePayload]

      if (transferQty > 0 && formData.destinationBranchId !== null) {
        payloads.push({
          product_id: formData.productId,
          branch_id: formData.destinationBranchId === 0 ? null : formData.destinationBranchId,
          employee_id: formData.exporterId ?? undefined,
          qty_receive: transferQty,
          qty_sale: 0,
          qty_gift: 0,
          qty_use: 0,
          transfer_from_branch_id: sourceBranchId ?? 0,
          note: destinationNote,
        })
      }

      await createMutation.mutateAsync(payloads)

      toast.success("Lưu dữ liệu kho thành công!")

      onClose()
    } catch (error) {
      console.error("[v0] Error saving stock:", error)
      toast.error("Lỗi khi lưu dữ liệu kho", {
        description: error instanceof Error ? error.message : "Vui lòng thử lại sau",
      })
    }
  }

  const handleDialogChange = (open: boolean) => {
    if (!open && !isUiBlocked) {
      onClose()
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleDialogChange} >
      <DialogContent
        className="relative flex min-h-0 w-full max-w-[calc(100vw-2rem)] max-h-[min(88dvh,760px)] flex-col gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-4xl lg:max-w-5xl"
        showCloseButton={false}
        centerWhenFits
        aria-busy={isUiBlocked}
        onEscapeKeyDown={(event) => {
          if (isUiBlocked) {
            event.preventDefault()
          }
        }}
        onInteractOutside={(event) => {
          if (isUiBlocked) {
            event.preventDefault()
          }
        }}
      >
        {isUiBlocked && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-white/75 backdrop-blur-[1px]">
            <div className="flex items-center gap-3 rounded-xl border border-blue-100 bg-white px-4 py-3 shadow-lg">
              <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
              <div className="text-sm font-medium text-gray-700">{blockingMessage}</div>
            </div>
          </div>
        )}
        <DialogHeader className="flex-shrink-0 border-b px-4 py-4 sm:px-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-1">
              <DialogTitle className="flex items-center gap-2 text-lg font-semibold text-gray-800">
                <Package className="w-5 h-5 text-blue-600" />
                Quản lý kho
              </DialogTitle>
              <p className="text-sm text-gray-500">
                Cập nhật tồn kho, nhập xuất và lịch sử luân chuyển sản phẩm.
              </p>
            </div>

            <div className="grid w-full gap-2 sm:grid-cols-2 lg:w-auto lg:grid-cols-[minmax(0,200px)_minmax(0,200px)_auto] lg:items-end">
              <div className="min-w-0 space-y-1">
                <Label className="text-[11px] font-medium text-purple-700">
                  Kho nguồn
                </Label>
                <Select
                  value={selectedBranchId.toString()}
                  onValueChange={handleWarehouseChange}
                  disabled={!!selectedItem || isUiBlocked}
                >
                  <SelectTrigger className="h-8 text-xs border-purple-200 bg-purple-50/50">
                    <SelectValue placeholder="Chọn kho nguồn" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">Kho tổng</SelectItem>
                    {branches.map((b) => (
                      <SelectItem key={b.id} value={b.id.toString()}>
                        {b.branch_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="min-w-0 space-y-1">
                <Label className="text-[11px] font-medium text-purple-700">
                  Kho đích
                </Label>
                <Select
                  value={formData.destinationBranchId?.toString() ?? ""}
                  disabled={isUiBlocked}
                  onValueChange={(value) =>
                    setFormData((prev) => ({
                      ...prev,
                      destinationBranchId: Number.parseInt(value, 10),
                    }))
                  }
                >
                  <SelectTrigger className="h-8 text-xs border-purple-200 bg-purple-50/50">
                    <SelectValue placeholder="Chọn kho đích" />
                  </SelectTrigger>
                  <SelectContent>
                    {selectedBranchId !== 0 && (
                      <SelectItem value="0">Kho tổng</SelectItem>
                    )}
                    {branches
                      .filter((branch) => branch.id !== selectedBranchId)
                      .map((branch) => (
                        <SelectItem
                          key={branch.id}
                          value={branch.id.toString()}
                        >
                          {branch.branch_name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowHistoryModal(true)}
                disabled={isUiBlocked}
                className="h-8 w-full border-purple-300 text-purple-600 hover:bg-purple-50 sm:w-auto"
              >
                <History className="w-4 h-4" />
                Xem lịch sử
              </Button>
            </div>
          </div>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 overscroll-contain sm:px-5">
          <div className="space-y-5">
            {/* Section 1: Product Information */}
            <div className="space-y-3">
              <div className="mb-1.5 flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center">
                  <Package className="w-3 h-3 text-blue-600" />
                </div>
                <h3 className="font-semibold text-gray-700 text-sm">Thông tin sản phẩm</h3>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="productName" className="text-xs font-medium text-gray-600">
                    Tên sản phẩm <span className="text-red-500">*</span>
                  </Label>
                  <Popover open={productSearchOpen} onOpenChange={setProductSearchOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        disabled={!!selectedItem || isUiBlocked}
                        className={cn(
                          "w-full justify-between h-9 text-sm transition-all",
                          formData.productId ? "border-green-400 bg-green-50/50" : "border-gray-200",
                          !!selectedItem && "opacity-70 cursor-not-allowed",
                        )}
                      >
                        <span className="truncate">{formData.productName || "Tìm kiếm sản phẩm..."}</span>
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent
                      className="w-[min(28rem,calc(100vw-2.5rem))] p-0"
                      align="start"
                    >
                      <Command>
                        <CommandInput placeholder="Tìm sản phẩm..." />
                        <CommandList>
                          <CommandEmpty>Không tìm thấy sản phẩm.</CommandEmpty>
                          <CommandGroup>
                            {products.map((product) => (
                              <CommandItem
                                key={product.id}
                                value={product.product_name}
                                onSelect={() => handleProductSelect(product)}
                                className="hover:bg-blue-600 hover:text-white data-[selected=true]:bg-blue-600 data-[selected=true]:text-white cursor-pointer"
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    formData.productId === product.id ? "opacity-100" : "opacity-0",
                                  )}
                                />
                                <div className="flex flex-col">
                                  <span className="font-medium">{product.product_name}</span>
                                  <span className="text-xs opacity-80">
                                    Mã: {product.product_code} | ĐV: {product.unit}
                                  </span>
                                </div>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="exporter" className="text-xs font-medium text-gray-600">
                    Người thực hiện
                  </Label>
                  <Popover open={employeeSearchOpen} onOpenChange={setEmployeeSearchOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        disabled={isUiBlocked}
                        className={cn(
                          "w-full justify-between h-9 text-sm transition-all",
                          formData.exporterId ? "border-green-400 bg-green-50/50" : "border-gray-200",
                        )}
                      >
                        <span className="truncate">{formData.exporter || "Chọn nhân viên..."}</span>
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent
                      className="w-[min(24rem,calc(100vw-2.5rem))] p-0"
                      align="start"
                    >
                      <Command>
                        <CommandInput placeholder="Tìm nhân viên..." />
                        <CommandList>
                          <CommandEmpty>Không tìm thấy nhân viên.</CommandEmpty>
                          <CommandGroup>
                            {employees.map((employee) => (
                              <CommandItem
                                key={employee.id}
                                value={`${employee.id}-${employee.full_name}`}
                                onSelect={() => {
                                  setFormData({
                                    ...formData,
                                    exporter: employee.full_name,
                                    exporterId: employee.id,
                                  })
                                  setEmployeeSearchOpen(false)
                                }}
                                className="hover:bg-blue-600 hover:text-white data-[selected=true]:bg-blue-600 data-[selected=true]:text-white cursor-pointer"
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    formData.exporterId === employee.id ? "opacity-100" : "opacity-0",
                                  )}
                                />
                                <div className="flex flex-col">
                                  <span className="font-medium">{employee.full_name}</span>
                                  <span className="text-xs opacity-80">
                                    {employee.position_name} - {employee.branch_name}
                                  </span>
                                </div>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="unit" className="text-xs font-medium text-gray-600">
                    Đơn vị
                  </Label>
                  <Input
                    value={formData.unit}
                    disabled
                    className={cn("h-9 transition-all", formData.unit ? "border-green-400 bg-green-50/50" : "bg-gray-50")}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-gray-600">Ngày thực hiện</Label>
                  <Input
                    value={format(new Date(), "HH:mm:ss dd/MM/yyyy", {
                      locale: vi,
                    })}
                    disabled
                    className="h-9 bg-blue-50/50 border-blue-200"
                  />
                </div>
              </div>
            </div>

            <div className="my-4 border-t border-gray-100" />

            {/* Section 2: Stock Movement & Status */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {/* Left Column: Inputs */}
              <div className="space-y-3">
                <div className="mb-1.5 flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-purple-100 flex items-center justify-center">
                    <ArrowRight className="w-3 h-3 text-purple-600" />
                  </div>
                  <h3 className="font-semibold text-gray-700 text-sm">Biến động kho</h3>
                </div>

                <div className="space-y-3 rounded-lg border border-gray-200 bg-gray-50/50 p-3.5">
                  {/* Import Section */}
                  <div>
                    <h4 className="mb-2 flex items-center gap-1 text-xs font-semibold text-green-700">
                      <ArrowDown className="w-3 h-3" /> NHẬP KHO
                    </h4>
                    <div className="grid grid-cols-1 gap-2.5">
                      <div className="space-y-1.5">
                        <Label htmlFor="exportedToSpa" className="text-xs font-medium text-gray-600">
                          {selectedBranchId === 0 ? "Sản phẩm xuất về Spa (Nhập từ bên ngoài)" : "Sản phẩm xuất về Spa (Nhập từ kho khác)"}
                        </Label>
                        <NumberInput
                          id="exportedToSpa"
                          value={formData.exportedToSpa}
                          onChange={(value) => handleInputChange("exportedToSpa", value.toString())}
                          placeholder="0"
                          disabled={isUiBlocked}
                          className="h-9 border-green-200 focus:border-green-400 bg-white"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-dashed border-gray-200" />

                  {/* Export Section */}
                  <div>
                    <h4 className="mb-2 flex items-center gap-1 text-xs font-semibold text-red-700">
                      <ArrowUp className="w-3 h-3" /> XUẤT KHO
                    </h4>
                    <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-medium text-gray-600">Bán hàng</Label>
                        <NumberInput
                          value={formData.soldProducts}
                          onChange={(value) => handleInputChange("soldProducts", value.toString())}
                          placeholder="0"
                          disabled={isUiBlocked}
                          className="h-9 bg-white"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-medium text-gray-600">Tặng</Label>
                        <NumberInput
                          value={formData.giftProducts}
                          onChange={(value) => handleInputChange("giftProducts", value.toString())}
                          placeholder="0"
                          disabled={isUiBlocked}
                          className="h-9 bg-white"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-medium text-gray-600">Dùng tại Spa</Label>
                        <NumberInput
                          value={formData.spaUsedProducts}
                          onChange={(value) => handleInputChange("spaUsedProducts", value.toString())}
                          placeholder="0"
                          disabled={isUiBlocked}
                          className="h-9 bg-white"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-medium text-gray-600">Số lượng chuyển kho</Label>
                        <NumberInput
                          value={formData.exportedToBranch}
                          onChange={(value) => handleInputChange("exportedToBranch", value.toString())}
                          placeholder="0"
                          disabled={isUiBlocked}
                          className="h-9 bg-white"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Stock Status Visualization */}
              <div className="space-y-3">
                <div className="mb-1.5 flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center">
                    <TrendingUp className="w-3 h-3 text-blue-600" />
                  </div>
                  <h3 className="font-semibold text-gray-700 text-sm">Trạng thái tồn kho</h3>
                </div>

                <div className="space-y-3 rounded-lg border border-blue-100 bg-white p-3.5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Tồn đầu kỳ</span>
                    <span className="text-base font-semibold text-gray-800">{initialStock}</span>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-green-600 flex items-center gap-1">
                        <ArrowDown className="w-3 h-3" /> Nhập thêm
                      </span>
                      <span className="font-medium text-green-700">+ {Number.parseInt(formData.exportedToSpa) || 0}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-red-600 flex items-center gap-1">
                        <ArrowUp className="w-3 h-3" /> Tổng xuất
                      </span>
                      <span className="font-medium text-red-700">
                        -{" "}
                        {(Number.parseInt(formData.soldProducts) || 0) +
                          (Number.parseInt(formData.giftProducts) || 0) +
                          (Number.parseInt(formData.spaUsedProducts) || 0) +
                          (Number.parseInt(formData.exportedToBranch) || 0)}
                      </span>
                    </div>
                  </div>

                  <div className="border-t border-gray-100" />

                  <div className="flex items-center justify-between pt-1">
                    <span className="font-semibold text-gray-800">Tồn cuối kỳ</span>
                    <div className="w-32">
                      <NumberInput
                        value={formData.remainingStock}
                        onChange={(value) => handleInputChange("remainingStock", value.toString())}
                        placeholder={initialStock.toString()}
                        disabled={isUiBlocked}
                        className="h-10 text-xl font-bold text-blue-600 border-blue-200 focus:border-blue-500 text-right"
                      />
                    </div>
                  </div>
                </div>

                {/* Notes Section moved here for better layout balance */}
                <div className="space-y-1.5 pt-1">
                  <Label htmlFor="notes" className="text-xs font-medium text-gray-600">
                    Ghi chú
                  </Label>
                  <Textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="Ghi chú..."
                    rows={3}
                    disabled={isUiBlocked}
                    className={cn(
                      "min-h-[72px] resize-none text-sm",
                      formData.notes ? "border-blue-200 bg-blue-50/30" : "border-gray-200",
                    )}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="flex-shrink-0 justify-between border-t px-5 py-3 sm:flex-row">
          <Button variant="outline" onClick={onClose} disabled={isUiBlocked} className="h-9 bg-transparent">
            Hủy
          </Button>
          <Button
            onClick={handleSave}
            disabled={isUiBlocked}
            className="h-9 min-w-[140px] bg-gradient-to-r from-blue-600 to-green-600 hover:from-blue-700 hover:to-green-700"
          >
            {createMutation.isPending && (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
            )}
            <Check className="w-4 h-4 mr-1" />
            Lưu thay đổi
          </Button>
        </DialogFooter>
      </DialogContent>

      <WarehouseHistoryModal
        isOpen={showHistoryModal}
        onClose={() => setShowHistoryModal(false)}
        productId={formData.productId}
        productName={formData.productName}
        branchId={selectedBranchId}
      />
    </Dialog>
  )
}
