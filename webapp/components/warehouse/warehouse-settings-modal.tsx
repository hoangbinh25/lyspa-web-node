"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useGetListEmployee } from "@/queries/employee"
import type { IBranchListItem } from "@/lib/api/branch"
import { Checkbox } from "@/components/ui/checkbox"
import { Users, Building2, UserCog, Save } from "lucide-react"
import { toast } from "sonner"
import { useGetBranchList } from "@/queries/branches"

interface WarehouseSettingsModalProps {
  isOpen: boolean
  onClose: () => void
}

interface BranchAdjuster {
  branchId: number
  branchName: string
  employeeIds: number[]
}

export function WarehouseSettingsModal({ isOpen, onClose }: WarehouseSettingsModalProps) {
  const [mainAdjusterIds, setMainAdjusterIds] = useState<number[]>([])
  const [branchAdjusters, setBranchAdjusters] = useState<BranchAdjuster[]>([])

  const { data: employeesData } = useGetListEmployee(
    {
      page_size: 50, // Get all employees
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

  const branches = branchesData?.pages.flatMap((page) => page.items) || []

  const handleBranchEmployeeToggle = (branchId: number, employeeId: number) => {
    setBranchAdjusters((prev) =>
      prev.map((adjuster) => {
        if (adjuster.branchId === branchId) {
          const isSelected = adjuster.employeeIds.includes(employeeId)
          return {
            ...adjuster,
            employeeIds: isSelected
              ? adjuster.employeeIds.filter((id) => id !== employeeId)
              : [...adjuster.employeeIds, employeeId],
          }
        }
        return adjuster
      }),
    )
  }

  const handleMainAdjusterToggle = (employeeId: number) => {
    setMainAdjusterIds((prev) => {
      const isSelected = prev.includes(employeeId)
      if (isSelected) {
        return prev.filter((id) => id !== employeeId)
      } else {
        return [...prev, employeeId]
      }
    })
  }

  const handleSave = () => {
    if (mainAdjusterIds.length === 0) {
      toast.error("Vui lòng chọn ít nhất một người điều chỉnh chính")
      return
    }

    // Log the settings (in real app, would save to backend)
    console.log(" Warehouse settings:", {
      mainAdjusterIds,
      branchAdjusters,
    })

    toast.success("Lưu thiết lập kho thành công!")
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader className="bg-gradient-to-r from-blue-500 to-indigo-500 -mx-6 -mt-6 px-6 py-4 rounded-t-lg">
          <DialogTitle className="text-white flex items-center gap-2 text-lg">
            <UserCog className="w-5 h-5" />
            Thiết lập kho
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4 overflow-y-auto flex-1">
          {/* Main Adjuster Section */}
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg p-4 border-2 border-blue-200 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center shadow-md">
                <Users className="w-4 h-4 text-white" />
              </div>
              <h3 className="text-sm font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                Người điều chỉnh chính
              </h3>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium text-gray-700">
                Chọn nhân viên <span className="text-red-500">*</span>
              </Label>
              <div className="bg-white rounded-lg p-3 border border-blue-200 shadow-sm">
                <div className="grid grid-cols-2 gap-2 max-h-[200px] overflow-y-auto">
                  {employees.map((employee) => (
                    <div
                      key={employee.id}
                      className="flex items-center space-x-2 p-2 rounded-lg hover:bg-blue-50 transition-colors"
                    >
                      <Checkbox
                        id={`main-adjuster-${employee.id}`}
                        checked={mainAdjusterIds.includes(employee.id)}
                        onCheckedChange={() => handleMainAdjusterToggle(employee.id)}
                        className="border-blue-300 data-[state=checked]:bg-blue-500"
                      />
                      <Label htmlFor={`main-adjuster-${employee.id}`} className="text-sm cursor-pointer flex-1">
                        <div className="flex flex-col">
                          <span className="font-medium text-gray-700">{employee.full_name}</span>
                          <span className="text-xs text-gray-500">
                            {employee.branch_name} - {employee.position_name}
                          </span>
                        </div>
                      </Label>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Branch Adjusters Section */}
          {/* <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-lg p-4 border-2 border-indigo-200 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center shadow-md">
                <Building2 className="w-4 h-4 text-white" />
              </div>
              <h3 className="text-sm font-semibold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                Người điều chỉnh kho theo chi nhánh
              </h3>
            </div>

            <div className="space-y-4">
              {branchAdjusters.map((branchAdjuster) => {
                const branchEmployees = employees.filter((emp) => emp.branch_id === branchAdjuster.branchId)

                return (
                  <div
                    key={branchAdjuster.branchId}
                    className="bg-white rounded-lg p-3 border border-indigo-200 shadow-sm"
                  >
                    <div className="flex items-center gap-2 mb-3">
                      <Building2 className="w-4 h-4 text-indigo-600" />
                      <h4 className="font-semibold text-sm text-gray-800">{branchAdjuster.branchName}</h4>
                      <span className="ml-auto text-xs text-gray-500">
                        {branchAdjuster.employeeIds.length} người được chọn
                      </span>
                    </div>

                    {branchEmployees.length > 0 ? (
                      <div className="grid grid-cols-2 gap-2 max-h-[200px] overflow-y-auto">
                        {branchEmployees.map((employee) => (
                          <div
                            key={employee.id}
                            className="flex items-center space-x-2 p-2 rounded-lg hover:bg-indigo-50 transition-colors"
                          >
                            <Checkbox
                              id={`branch-${branchAdjuster.branchId}-emp-${employee.id}`}
                              checked={branchAdjuster.employeeIds.includes(employee.id)}
                              onCheckedChange={() => handleBranchEmployeeToggle(branchAdjuster.branchId, employee.id)}
                              className="border-indigo-300 data-[state=checked]:bg-indigo-500"
                            />
                            <Label
                              htmlFor={`branch-${branchAdjuster.branchId}-emp-${employee.id}`}
                              className="text-sm cursor-pointer flex-1"
                            >
                              <div className="flex flex-col">
                                <span className="font-medium text-gray-700">{employee.full_name}</span>
                                <span className="text-xs text-gray-500">{employee.position_name}</span>
                              </div>
                            </Label>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500 italic">Không có nhân viên trong chi nhánh này</p>
                    )}
                  </div>
                )
              })}
            </div>
          </div> */}
        </div>

        <DialogFooter className="border-t pt-4">
          <Button variant="outline" onClick={onClose} className="border-gray-300 hover:bg-gray-50 bg-transparent">
            Hủy
          </Button>
          <Button
            onClick={handleSave}
            className="bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 text-white shadow-md"
          >
            <Save className="w-4 h-4 mr-2" />
            Lưu thiết lập
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
