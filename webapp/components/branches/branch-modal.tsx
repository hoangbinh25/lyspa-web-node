"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { X, Search, Phone, MapPin, Building2 } from "lucide-react"
import type { IBranchListItem, IBranchCreateUpdate } from "@/lib/api/branch"
import { useCreateBranch, useUpdateBranch } from "@/queries/branches"
import { toast } from "sonner"
import { queryClient } from "@/queries"

interface BranchModalProps {
  isOpen: boolean
  onClose: () => void
  branch?: IBranchListItem | null
}

export function BranchModal({ isOpen, onClose, branch }: BranchModalProps) {
  const isEdit = !!branch
  const [phoneNumber1, setPhoneNumber1] = useState("")
  const [phoneNumber2, setPhoneNumber2] = useState("")

  const [formData, setFormData] = useState<IBranchCreateUpdate>({
    branch_name: "",
    address: "",
    city: "",
    phone_number: "",
    is_active: true,
  })

  const { mutate: createBranch, isPending: isCreating } = useCreateBranch()
  const { mutate: updateBranch, isPending: isUpdating } = useUpdateBranch()

  useEffect(() => {
    if (branch) {
      const phones = (branch.phone_number || branch.phone)?.split(" - ") || []
      setPhoneNumber1(phones[0] || "")
      setPhoneNumber2(phones[1] || "")

      setFormData({
        branch_name: branch.branch_name,
        address: branch.address || "",
        city: branch.city || "",
        phone_number: branch.phone_number || branch.phone || branch.phoneNumber || "",
        is_active: branch.is_active,
      })
    } else {
      setFormData({
        branch_name: "",
        address: "",
        city: "",
        phone_number: "",
        is_active: true,
      })
      setPhoneNumber1("")
      setPhoneNumber2("")
    }
  }, [branch])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    const phones = []
    if (phoneNumber1) phones.push(phoneNumber1.trim())
    if (phoneNumber2) phones.push(phoneNumber2.trim())
    const fullPhone = phones.join(" - ")

    const dataToSubmit: IBranchCreateUpdate = {
      branch_name: formData.branch_name,
      ...(formData.address ? { address: formData.address } : {}),
      ...(formData.city ? { city: formData.city } : {}),
      ...(fullPhone ? { phone_number: fullPhone } : {}),
      is_active: formData.is_active,
    }

    if (isEdit && branch) {
      updateBranch(
        { id: branch.id, data: dataToSubmit },
        {
          onSuccess: () => {
            toast.success("Cập nhật chi nhánh thành công")
            queryClient.invalidateQueries({ queryKey: ["branch-list"] })
            queryClient.invalidateQueries({ queryKey: ["branch-detail", branch.id] })
            onClose()
          },
          onError: () => {
            toast.error("Lỗi khi cập nhật chi nhánh")
          },
        },
      )
    } else {
      createBranch(dataToSubmit, {
        onSuccess: () => {
          toast.success("Tạo chi nhánh thành công")
          queryClient.invalidateQueries({ queryKey: ["branch-list"] })
          onClose()
        },
        onError: () => {
          toast.error("Lỗi khi tạo chi nhánh")
        },
      })
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white flex-shrink-0 rounded-t-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Building2 className="w-5 h-5" />
              <h2 className="text-lg font-semibold">{isEdit ? "Chỉnh sửa chi nhánh" : "Tạo chi nhánh mới"}</h2>
            </div>
            <button
              onClick={onClose}
              className="h-8 w-8 rounded-lg hover:bg-white/20 transition-colors flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Form Content */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">
              Backend hiện chỉ nhận các trường: Tên chi nhánh, Địa chỉ, Khu vực (city), Số điện thoại và Trạng thái.
              Những trường khác sẽ bị bỏ qua khi lưu.
            </div>
            {/* THÔNG TIN CƠ BẢN */}
            <div className="space-y-4">
              <div className="flex items-center space-x-2 text-sm font-semibold text-gray-700 pb-2 border-b border-gray-200">
                <Building2 className="w-4 h-4 text-blue-600" />
                <span>THÔNG TIN CƠ BẢN</span>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700 block">
                  Tên chi nhánh <span className="text-red-500">*</span>
                </label>
                <input
                  required
                  value={formData.branch_name}
                  onChange={(e) => setFormData({ ...formData, branch_name: e.target.value })}
                  placeholder="Nhập tên chi nhánh"
                  className="w-full h-10 px-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                />
              </div>
            </div>

            {/* THÔNG TIN LIÊN HỆ */}
            <div className="space-y-4">
              <div className="flex items-center space-x-2 text-sm font-semibold text-gray-700 pb-2 border-b border-gray-200">
                <Phone className="w-4 h-4 text-blue-600" />
                <span>THÔNG TIN LIÊN HỆ</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700 block">Điện thoại 1</label>
                  <input
                    value={phoneNumber1}
                    onChange={(e) => setPhoneNumber1(e.target.value)}
                    placeholder="0912 345 678"
                    className="w-full h-10 px-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700 block">Điện thoại 2</label>
                  <input
                    value={phoneNumber2}
                    onChange={(e) => setPhoneNumber2(e.target.value)}
                    placeholder="0912 345 678"
                    className="w-full h-10 px-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
            </div>

            {/* ĐỊA CHỈ */}
            <div className="space-y-4">
              <div className="flex items-center space-x-2 text-sm font-semibold text-gray-700 pb-2 border-b border-gray-200">
                <MapPin className="w-4 h-4 text-blue-600" />
                <span>ĐỊA CHỈ</span>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700 block">Địa chỉ chi tiết</label>
                <input
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Số nhà, tên đường..."
                  className="w-full h-10 px-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700 block">Khu vực</label>
                  <div className="relative">
                    <input
                      value={formData.city || ""}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      placeholder="Chọn khu vực"
                      className="w-full h-10 px-3 pr-9 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex-shrink-0 px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-end space-x-3 rounded-b-lg">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-6 border border-gray-300 rounded-lg hover:bg-gray-100 font-medium transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isCreating || isUpdating}
              className="h-10 px-8 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-medium rounded-lg transition-all disabled:opacity-70 disabled:cursor-not-allowed shadow-lg shadow-blue-500/30"
            >
              {isCreating || isUpdating ? (
                <span className="flex items-center">
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  Đang xử lý...
                </span>
              ) : (
                <span>Lưu</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
