"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { DateInputPicker } from "@/components/ui/date-input-picker"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { X, Upload, Loader2, Package, Tag, DollarSign, Clock, FileText } from "lucide-react"
import { toMinutes } from "@/lib/utils/time"
import type { IUploadImageByEntityResponse } from "@/lib/api/common"
import { toast } from "sonner"

interface CrudModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (data: any) => void
  onDelete?: () => void
  closeOnSave?: boolean

  title: string
  data?: any
  fields: Array<{
    key: string
    label: string
    type: "text" | "textarea" | "select" | "number" | "file"
    options?: Array<{ value: string; label: string }>
    required?: boolean
    valueType?: "time" | "boolean" | "number" | null
    isVisible?: boolean
    isReadOnly?: boolean
    onFileUpload?: (
      data: {
        entity_id?: string
        files: File[]
      },
      options: {
        onSuccess: (data: IUploadImageByEntityResponse) => void
        onError: (error: any) => void
      },
    ) => void
    isLoading?: boolean
  }>
  mode: "create" | "edit" | "view"
}

export function CrudModal({
  isOpen,
  onClose,
  onSave,
  onDelete,
  closeOnSave = true,
  title,
  data,
  fields,
  mode,
}: CrudModalProps) {
  const [formData, setFormData] = useState<any>({})
  const [errors, setErrors] = useState<any>({})

  useEffect(() => {
    if (data) {
      setFormData(data)
    } else {
      setFormData({})
    }
    setErrors({})
  }, [data, isOpen])

  const handleInputChange = (key: string, value: any) => {
    if (fields.find((field) => field.key === key)?.type === "file") {
      fields
        .find((field) => field.key === key)
        ?.onFileUpload?.(
          { entity_id: formData?.id || "0", files: [value] },
          {
            onSuccess: (data) => {
              console.log("CRUD_SUCCESS>>>", data)
              setFormData((prev: any) => ({
                ...prev,
                [key]: data?.uploaded?.[0]?.url || "",
              }))
            },
            onError: (error) => {
              toast(error?.message || "Lỗi khi tải ảnh", {
                duration: 3000,
              })
              console.log("CRUD_ERR>>>", error)
              setErrors((prev: any) => ({ ...prev, [key]: error?.message }))
            },
          },
        )
      return
    }
    setFormData((prev: any) => ({ ...prev, [key]: value }))
    if (errors[key]) {
      setErrors((prev: any) => ({ ...prev, [key]: null }))
    }
  }

  const validateForm = () => {
    const newErrors: any = {}
    fields.forEach((field) => {
      const value = formData[field.key]
      const isEmpty =
        value === undefined ||
        value === null ||
        (typeof value === "string" && value.trim() === "")

      if (field.required && isEmpty) {
        newErrors[field.key] = `${field.label} là bắt buộc`
      }
    })
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSave = () => {
    if (validateForm()) {
      onSave(formData)
      if (closeOnSave) {
        onClose()
      }
    }
  }

  const handleDelete = () => {
    if (onDelete && window.confirm("Bạn có chắc chắn muốn xóa mục này?")) {
      onDelete()
      onClose()
    }
  }

  console.log("FORM>>>", formData)

  const renderField = (field: any) => {
    const isDisabled = mode === "view"

    switch (field.type) {
      case "textarea":
        return (
          <Textarea
            value={formData[field.key] || ""}
            onChange={(e) => handleInputChange(field.key, e.target.value)}
            disabled={isDisabled}
            placeholder={`Nhập ${field.label.toLowerCase()}...`}
            className={`${
              errors[field.key] ? "border-red-500" : ""
            } bg-white border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 min-h-[80px] resize-none`}
            readOnly={field.isReadOnly}
          />
        )
      case "select": {
        const cur = formData[field.key]

        const castFromString = (v: string) => {
          switch (field.valueType) {
            case "boolean":
              return v === "true"
            case "number":
              return Number(v)
            default:
              return v
          }
        }

        return (
          <Select
            value={cur === undefined || cur === null ? undefined : String(cur)}
            onValueChange={(v) => handleInputChange(field.key, castFromString(v))}
            disabled={isDisabled}
          >
            <SelectTrigger
              className={`${
                errors[field.key] ? "border-red-500" : ""
              } bg-white border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 h-10`}
            >
              <SelectValue placeholder={`Chọn ${field.label.toLowerCase()}`} />
            </SelectTrigger>

            <SelectContent className="border border-gray-200">
              {field.options?.map((option: any) => (
                <SelectItem key={String(option.value)} value={String(option.value)}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )
      }
      case "file":
        return (
          <div className="space-y-3">
            <div
              onClick={() => {
                if (!isDisabled) {
                  const input = document.querySelector(
                    `input[type="file"][data-key="${field.key}"]`,
                  ) as HTMLInputElement
                  input?.click()
                }
              }}
              className="relative border-2 border-dashed border-gray-300 rounded-xl p-6 text-center cursor-pointer hover:border-blue-400 hover:bg-blue-50/30 transition-all group"
            >
              {field.isLoading ? (
                <Loader2 className="w-10 h-10 mx-auto text-blue-500 animate-spin" />
              ) : formData[field.key] ? (
                <div className="relative">
                  <img
                    src={
                      formData[field.key].startsWith("http")
                        ? formData[field.key]
                        : URL.createObjectURL(formData[field.key])
                    }
                    alt="Preview"
                    className="w-full h-32 object-cover rounded-lg"
                  />
                  {!isDisabled && (
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center">
                      <Upload className="w-8 h-8 text-white" />
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <div className="w-12 h-12 mx-auto mb-3 bg-blue-100 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Upload className="w-6 h-6 text-blue-600" />
                  </div>
                  <p className="text-sm text-gray-600 font-medium">Tải ảnh lên</p>
                  <p className="text-xs text-gray-400 mt-1">PNG, JPG tối đa 5MB</p>
                </div>
              )}
              <input
                type="file"
                accept="image/*"
                data-key={field.key}
                onChange={(e) => handleInputChange(field.key, e.target.files?.[0])}
                disabled={isDisabled}
                className="hidden"
              />
            </div>
          </div>
        )

      case "date":
        return (
          <DateInputPicker
            value={formData[field.key] ? new Date(formData[field.key] as string) : null}
            onChange={(date) => handleInputChange(field.key, date)}
            disabled={isDisabled}
            inputClassName={`${
              errors[field.key] ? "border-red-500" : ""
            } bg-white border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 h-10 w-full justify-between`}
          />
        )

      default:
        return (
          <Input
            type={field.type}
            value={formData[field.key] || ""}
            onChange={(e) => handleInputChange(field.key, e.target.value)}
            onBlur={(e) => {
              if (field.valueType === "time") {
                handleInputChange(field.key, toMinutes(e.target.value))
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault()
                ;(e.currentTarget as HTMLInputElement).blur()
              }
            }}
            disabled={isDisabled}
            readOnly={field.isReadOnly}
            placeholder={`Nhập ${field.label.toLowerCase()}...`}
            className={`${
              errors[field.key] ? "border-red-500" : ""
            } ${field.isReadOnly ? "bg-gray-50" : "bg-white"} border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 h-10`}
          />
        )
    }
  }

  const organizedFields = {
    basic: fields.filter((f) => ["name", "code", "service_type_id"].includes(f.key)),
    pricing: fields.filter((f) => ["cost_price", "sell_price", "unit_of_measure"].includes(f.key)),
    time: fields.filter((f) => ["process_time"].includes(f.key)),
    details: fields.filter((f) => ["description", "image", "is_active"].includes(f.key)),
  }

  const Section = ({ title, icon: Icon, children, gradient }: any) => (
    <div className={`rounded-xl border border-gray-100 p-5 bg-gradient-to-br ${gradient} shadow-sm`}>
      <div className="flex items-center gap-2 mb-4">
        <div className="p-1.5 bg-white rounded-lg shadow-sm">
          <Icon className="h-4 w-4 text-gray-700" />
        </div>
        <h3 className="font-semibold text-gray-900 text-sm">{title}</h3>
      </div>
      <div className="space-y-4">{children}</div>
    </div>
  )

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent
        showCloseButton={false}
        className="min-w-3xl max-h-[90vh] overflow-hidden flex flex-col bg-white p-0"
      >
        <DialogHeader className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-6 rounded-t-lg">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-semibold flex items-center gap-3">
              <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                <Package className="h-5 w-5" />
              </div>
              {title}
            </DialogTitle>
            <Button variant="ghost" size="sm" onClick={onClose} className="hover:bg-white/20 text-white">
              <X className="w-5 h-5" />
            </Button>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-gray-50">
          {organizedFields.basic.length > 0 && (
            <Section title="Thông tin cơ bản" icon={Tag} gradient="from-blue-50 to-white">
              <div className="grid grid-cols-2 gap-4">
                {organizedFields.basic.map(
                  (field) =>
                    (field.isVisible ?? true) && (
                      <div key={field.key} className={field.key === "name" ? "col-span-2" : ""}>
                        <Label htmlFor={field.key} className="text-sm font-medium text-gray-700 mb-2 block">
                          {field.label}
                          {field.required && <span className="text-red-500 ml-1">*</span>}
                        </Label>
                        {renderField(field)}
                        {errors[field.key] && (
                          <p className="text-red-500 text-xs mt-1.5 flex items-center gap-1">⚠️ {errors[field.key]}</p>
                        )}
                      </div>
                    ),
                )}
              </div>
            </Section>
          )}

          {organizedFields.pricing.length > 0 && (
            <Section title="Giá & Số lượng" icon={DollarSign} gradient="from-emerald-50 to-white">
              <div className="grid grid-cols-3 gap-4">
                {organizedFields.pricing.map(
                  (field) =>
                    (field.isVisible ?? true) && (
                      <div key={field.key}>
                        <Label htmlFor={field.key} className="text-sm font-medium text-gray-700 mb-2 block">
                          {field.label}
                          {field.required && <span className="text-red-500 ml-1">*</span>}
                        </Label>
                        {renderField(field)}
                        {errors[field.key] && (
                          <p className="text-red-500 text-xs mt-1.5 flex items-center gap-1">⚠️ {errors[field.key]}</p>
                        )}
                      </div>
                    ),
                )}
              </div>
            </Section>
          )}

          {organizedFields.time.length > 0 && (
            <Section title="Thời gian phục vụ" icon={Clock} gradient="from-violet-50 to-white">
              <div className="grid grid-cols-1 gap-4">
                {organizedFields.time.map(
                  (field) =>
                    (field.isVisible ?? true) && (
                      <div key={field.key}>
                        <Label htmlFor={field.key} className="text-sm font-medium text-gray-700 mb-2 block">
                          {field.label}
                          {field.required && <span className="text-red-500 ml-1">*</span>}
                        </Label>
                        {renderField(field)}
                        {errors[field.key] && (
                          <p className="text-red-500 text-xs mt-1.5 flex items-center gap-1">⚠️ {errors[field.key]}</p>
                        )}
                      </div>
                    ),
                )}
              </div>
            </Section>
          )}

          {organizedFields.details.length > 0 && (
            <Section title="Chi tiết & Trạng thái" icon={FileText} gradient="from-amber-50 to-white">
              <div className="space-y-4">
                {organizedFields.details.map(
                  (field) =>
                    (field.isVisible ?? true) && (
                      <div key={field.key}>
                        <Label htmlFor={field.key} className="text-sm font-medium text-gray-700 mb-2 block">
                          {field.label}
                          {field.required && <span className="text-red-500 ml-1">*</span>}
                        </Label>
                        {renderField(field)}
                        {errors[field.key] && (
                          <p className="text-red-500 text-xs mt-1.5 flex items-center gap-1">⚠️ {errors[field.key]}</p>
                        )}
                      </div>
                    ),
                )}
              </div>
            </Section>
          )}
        </div>

        <DialogFooter className="bg-white border-t p-6 flex justify-between items-center">
          <div>
            {mode === "edit" && onDelete && (
              <Button
                variant="outline"
                onClick={handleDelete}
                className="border-red-300 text-red-600 hover:bg-red-50 bg-transparent"
              >
                Xóa
              </Button>
            )}
          </div>
          <div className="flex space-x-3">
            <Button variant="outline" onClick={onClose} className="border-gray-300 hover:bg-gray-50 bg-transparent">
              {mode === "view" ? "Đóng" : "Hủy"}
            </Button>
            {mode !== "view" && (
              <Button
                onClick={handleSave}
                className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-md"
              >
                {mode === "create" ? "Tạo mới" : "Cập nhật"}
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
