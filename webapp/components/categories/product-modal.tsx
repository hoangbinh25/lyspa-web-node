"use client"

import { useState, useEffect } from "react"
import { X, Upload, Loader2, Package, DollarSign, Box, FileText } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { NumberInput } from "@/components/ui/number-input"
import type { IUploadImageByEntityResponse } from "@/lib/api/common"
import { toast } from "sonner"

interface ProductModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (data: any) => void
  product?: any
  productGroups?: Array<{ id: string; name: string }>
  onFileUpload?: (
    data: { entity_id?: string; files: File[] },
    options: {
      onSuccess: (data: IUploadImageByEntityResponse) => void
      onError: (error: any) => void
    },
  ) => void
  isUploading?: boolean
}

export function ProductModal({
  open,
  onOpenChange,
  onSave,
  product,
  productGroups = [],
  onFileUpload,
  isUploading = false,
}: ProductModalProps) {
  const [formData, setFormData] = useState<any>({})
  const [errors, setErrors] = useState<any>({})

  useEffect(() => {
    if (product) {
      setFormData({
        ...product,
        quantity: Number(product.quantity ?? 0),
      })
    } else {
      setFormData({
        is_active: true,
        quantity: 0,
      })
    }
    setErrors({})
  }, [product, open])

  const handleInputChange = (key: string, value: any) => {
    setFormData((prev: any) => ({ ...prev, [key]: value }))
    if (errors[key]) {
      setErrors((prev: any) => ({ ...prev, [key]: null }))
    }
  }

  const handleFileChange = (file: File) => {
    if (!onFileUpload) return

    onFileUpload(
      { entity_id: formData?.id || "0", files: [file] },
      {
        onSuccess: (data) => {
          setFormData((prev: any) => ({
            ...prev,
            image_url: data?.uploaded?.[0]?.url || "",
          }))
        },
        onError: (error) => {
          toast.error(error?.message || "Lỗi khi tải ảnh")
        },
      },
    )
  }

  const validateForm = () => {
    const newErrors: any = {}
    const requiredFields = ["product_name", "product_group_id", "brand_name", "unit", "sell_price"]

    requiredFields.forEach((field) => {
      if (!formData[field] || formData[field].toString().trim() === "") {
        newErrors[field] = "Trường này là bắt buộc"
      }
    })

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSave = () => {
    if (validateForm()) {
      const normalizedProductGroupId =
        typeof formData.product_group_id === "string" ? Number(formData.product_group_id) : formData.product_group_id

      onSave({
        ...formData,
        product_group_id: normalizedProductGroupId,
        quantity: Number(formData.quantity ?? 0),
      })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="min-w-3xl max-h-[90vh] overflow-hidden flex flex-col bg-white p-0"
        showCloseButton={false}
      >
        <DialogHeader className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-6 rounded-t-lg">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-semibold flex items-center gap-3">
              <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                <Package className="h-5 w-5" />
              </div>
              <span>{product ? "Cập nhật sản phẩm" : "Thêm sản phẩm mới"}</span>
            </DialogTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="hover:bg-white/20 text-white"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-gray-50">
          {/* Image Upload Section */}
          <div className="bg-gradient-to-br from-blue-50 to-white rounded-xl border border-gray-100 p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <div className="p-1.5 bg-white rounded-lg shadow-sm">
                <Upload className="h-4 w-4 text-gray-700" />
              </div>
              <Label className="text-sm font-semibold text-gray-900">Hình ảnh sản phẩm</Label>
            </div>
            <div className="flex gap-4 items-start">
              <div
                onClick={() => {
                  const input = document.querySelector("#product-image-input") as HTMLInputElement
                  input?.click()
                }}
                className="relative w-32 h-32 border-2 border-dashed border-gray-300 rounded-xl flex items-center justify-center cursor-pointer hover:border-blue-500 transition-all bg-white hover:shadow-md group"
              >
                {isUploading ? (
                  <Loader2 className="h-8 w-8 text-blue-500 animate-spin" />
                ) : formData.image_url ? (
                  <div className="relative w-full h-full">
                    <img
                      src={formData.image_url || "/placeholder.svg"}
                      alt="Preview"
                      className="w-full h-full object-cover rounded-xl"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl flex items-center justify-center">
                      <Upload className="h-6 w-6 text-white" />
                    </div>
                  </div>
                ) : (
                  <div className="text-center">
                    <div className="w-12 h-12 mx-auto mb-2 bg-blue-100 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Upload className="h-6 w-6 text-blue-600" />
                    </div>
                    <p className="text-xs text-gray-600 font-medium">Tải ảnh</p>
                  </div>
                )}
                <input
                  id="product-image-input"
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) handleFileChange(file)
                  }}
                  className="hidden"
                />
              </div>
              <div className="flex-1 text-sm text-gray-600 bg-amber-50 border border-amber-200 rounded-lg p-3">
                <p className="mb-1 font-medium text-amber-900">Hướng dẫn:</p>
                <p className="text-amber-700 text-xs">• Định dạng: JPG, PNG</p>
                <p className="text-amber-700 text-xs">• Kích thước tối đa: 5MB</p>
              </div>
            </div>
          </div>

          {/* Basic Information Section */}
          <div className="bg-gradient-to-br from-emerald-50 to-white rounded-xl border border-gray-100 p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <div className="p-1.5 bg-white rounded-lg shadow-sm">
                <Box className="h-4 w-4 text-gray-700" />
              </div>
              <h3 className="font-semibold text-gray-900 text-sm">Thông tin cơ bản</h3>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {product && (
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-gray-700">Mã sản phẩm</Label>
                  <Input value={formData.product_code || ""} disabled className="bg-gray-50 border-gray-200 h-10" />
                </div>
              )}

              <div className="space-y-2 col-span-2">
                <Label className="text-sm font-medium text-gray-700">
                  Tên sản phẩm <span className="text-red-500">*</span>
                </Label>
                <Input
                  value={formData.product_name || ""}
                  onChange={(e) => handleInputChange("product_name", e.target.value)}
                  placeholder="Nhập tên sản phẩm"
                  className={`bg-white border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 h-10 ${errors.product_name ? "border-red-500" : ""}`}
                />
                {errors.product_name && (
                  <p className="text-xs text-red-500 flex items-center gap-1">⚠️ {errors.product_name}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium text-gray-700">
                  Danh mục <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={formData.product_group_id?.toString() || ""}
                  onValueChange={(value) => handleInputChange("product_group_id", value)}
                >
                  <SelectTrigger
                    className={`bg-white border-gray-200 w-full h-10 ${errors.product_group_id ? "border-red-500" : ""}`}
                  >
                    <SelectValue placeholder="Chọn danh mục" />
                  </SelectTrigger>
                  <SelectContent>
                    {productGroups.map((group) => (
                      <SelectItem key={group.id} value={group.id.toString()}>
                        {group.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.product_group_id && (
                  <p className="text-xs text-red-500 flex items-center gap-1">⚠️ {errors.product_group_id}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium text-gray-700">
                  Nhãn hiệu <span className="text-red-500">*</span>
                </Label>
                <Input
                  value={formData.brand_name || ""}
                  onChange={(e) => handleInputChange("brand_name", e.target.value)}
                  placeholder="Nhập nhãn hiệu"
                  className={`bg-white border-gray-200 h-10 ${errors.brand_name ? "border-red-500" : ""}`}
                />
                {errors.brand_name && (
                  <p className="text-xs text-red-500 flex items-center gap-1">⚠️ {errors.brand_name}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium text-gray-700">
                  Đơn vị <span className="text-red-500">*</span>
                </Label>
                <Input
                  value={formData.unit || ""}
                  onChange={(e) => handleInputChange("unit", e.target.value)}
                  placeholder="VD: cái, hộp, kg"
                  className={`bg-white border-gray-200 h-10 ${errors.unit ? "border-red-500" : ""}`}
                />
                {errors.unit && <p className="text-xs text-red-500 flex items-center gap-1">⚠️ {errors.unit}</p>}
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium text-gray-700">Trạng thái</Label>
                <Select
                  value={formData.is_active?.toString() || "true"}
                  onValueChange={(value) => handleInputChange("is_active", value === "true")}
                >
                  <SelectTrigger className="bg-white border-gray-200 w-full h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="true">Còn hàng</SelectItem>
                    <SelectItem value="false">Hết hàng</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Pricing & Inventory Section */}
          <div className="bg-gradient-to-br from-violet-50 to-white rounded-xl border border-gray-100 p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <div className="p-1.5 bg-white rounded-lg shadow-sm">
                <DollarSign className="h-4 w-4 text-gray-700" />
              </div>
              <h3 className="font-semibold text-gray-900 text-sm">Giá & Tồn kho</h3>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="w-full">
                <Label className="text-sm font-medium text-gray-700">Giá gốc (VNĐ)</Label>
                <NumberInput
                  value={Number(formData.cost_price ?? 0)}
                  onChange={(value) => handleInputChange("cost_price", value)}
                  isMoney
                  className={`bg-white border-gray-200 h-10 ${errors.cost_price ? "border-red-500" : ""}`}
                />
                {errors.cost_price && (
                  <p className="text-xs text-red-500 flex items-center gap-1">⚠️ {errors.cost_price}</p>
                )}
              </div>

              <div className="w-full">
                <Label className="text-sm font-medium text-gray-700">
                  Giá bán (VNĐ) <span className="text-red-500">*</span>
                </Label>
                <NumberInput
                  value={Number(formData.sell_price ?? 0)}
                  onChange={(value) => handleInputChange("sell_price", value)}
                  isMoney
                  className={`bg-white border-gray-200 h-10 ${errors.sell_price ? "border-red-500" : ""}`}
                />
                {errors.sell_price && (
                  <p className="text-xs text-red-500 flex items-center gap-1">⚠️ {errors.sell_price}</p>
                )}
              </div>

              {/* <div className="space-y-2">
                <Label className="text-sm font-medium text-gray-700">
                  Số lượng <span className="text-red-500">*</span>
                </Label>
                <NumberInput
                  value={Number(formData.quantity ?? 0)}
                  onChange={(value) => handleInputChange("quantity", value)}
                  className={`bg-white border-gray-200 h-10 ${errors.quantity ? "border-red-500" : ""}`}
                />
                {errors.quantity && <p className="text-xs text-red-500 flex items-center gap-1">⚠️ {errors.quantity}</p>}
              </div> */}
            </div>
          </div>

          {/* Description Section */}
          <div className="bg-gradient-to-br from-amber-50 to-white rounded-xl border border-gray-100 p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <div className="p-1.5 bg-white rounded-lg shadow-sm">
                <FileText className="h-4 w-4 text-gray-700" />
              </div>
              <Label className="text-sm font-semibold text-gray-900">Mô tả sản phẩm</Label>
            </div>
            <Textarea
              value={formData.description || ""}
              onChange={(e) => handleInputChange("description", e.target.value)}
              placeholder="Nhập mô tả chi tiết về sản phẩm..."
              rows={3}
              className="resize-none bg-white border-gray-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
            />
          </div>
        </div>

        <div className="border-t bg-white p-6 flex justify-end gap-3">
          <Button variant="outline" onClick={() => onOpenChange(false)} className="border-gray-300 hover:bg-gray-50">
            Hủy
          </Button>
          <Button
            onClick={handleSave}
            className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-md"
          >
            {product ? "Cập nhật" : "Tạo mới"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
