"use client"

import { useEffect, type ReactNode } from "react"
import { useForm, Controller } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { NumberInput } from "@/components/ui/number-input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { X, Upload, Loader2, Package, Tag, DollarSign, Clock, FileText } from "lucide-react"
import type { IUploadImageByEntityResponse } from "@/lib/api/common"
import type { IServiceTypeListItem } from "@/lib/api/service-type"
import { toast } from "sonner"

const serviceSchema = z.object({
  id: z.any().optional(),
  name: z.string().min(1, "Tên dịch vụ là bắt buộc"),
  code: z.string().optional(),
  service_type_id: z.coerce.number({ required_error: "Vui lòng chọn danh mục" }).min(1, "Vui lòng chọn danh mục"),
  cost_price: z.coerce.number().default(0),
  sell_price: z.coerce.number().min(0, "Giá dịch vụ phải lớn hơn hoặc bằng 0"),
  process_time: z.coerce.number().min(1, "Thời gian phục vụ phải lớn hơn 0"),
  unit_of_measure: z.coerce.number().min(1, "Số buổi phải lớn hơn 0"),
  description: z.string().optional(),
  image: z.string().optional(),
  is_active: z.boolean().default(true),
})

type ServiceFormValues = z.infer<typeof serviceSchema>

const SERVICE_TIME_OPTIONS = Array.from({ length: 36 }, (_, index) => (index + 1) * 5)

interface ServiceModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (data: any) => void
  onDelete?: () => void
  title: string
  data?: any
  mode: "create" | "edit" | "view"
  serviceTypes: IServiceTypeListItem[]
  onFileUpload?: (
    data: { entity_id?: string; files: File[] },
    options: {
      onSuccess: (data: IUploadImageByEntityResponse) => void
      onError: (error: any) => void
    },
  ) => void
  isUploading?: boolean
}

interface ServiceSectionProps {
  title: string
  icon: React.ComponentType<{ className?: string }>
  children: ReactNode
  gradient: string
}

function ServiceSection({
  title,
  icon: Icon,
  children,
  gradient,
}: ServiceSectionProps) {
  return (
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
}

export function ServiceModal({
  open,
  onOpenChange,
  onSave,
  onDelete,
  title,
  data,
  mode,
  serviceTypes,
  onFileUpload,
  isUploading = false,
}: ServiceModalProps) {
  const isDisabled = mode === "view"

  const form = useForm<ServiceFormValues>({
    resolver: zodResolver(serviceSchema),
    defaultValues: {
      name: "",
      code: "",
      service_type_id: undefined,
      cost_price: 0,
      sell_price: 0,
      process_time: 0,
      unit_of_measure: 1,
      description: "",
      image: "",
      is_active: true,
    },
  })

  // Reset form when modal opens or data changes
  useEffect(() => {
    if (open) {
      if (data) {
        form.reset({
          id: data.id,
          name: data.name || "",
          code: data.code || "",
          service_type_id: data.service_type_id,
          cost_price: data.cost_price || 0,
          sell_price: data.sell_price || 0,
          process_time: data.process_time || 0,
          unit_of_measure: data.unit_of_measure ?? 1,
          description: data.description || "",
          image: data.image || "",
          is_active: data.is_active ?? true,
        })
      } else {
        form.reset({
          name: "",
          code: "",
          service_type_id: undefined,
          cost_price: 0,
          sell_price: 0,
          process_time: 0,
          unit_of_measure: 1,
          description: "",
          image: "",
          is_active: true,
        })
      }
    }
  }, [open, data, form])

  const handleFileChange = (file?: File) => {
    if (!file || !onFileUpload) return

    // We need an ID for file upload, usually existing entity ID or "0" for new
    const entityId = form.getValues("id") || "0"

    onFileUpload(
      { entity_id: String(entityId), files: [file] },
      {
        onSuccess: (result) => {
          const url = result?.uploaded?.[0]?.url || ""
          form.setValue("image", url)
        },
        onError: (error) => {
          toast.error(error?.message || "Lỗi khi tải ảnh")
        },
      },
    )
  }

  const onSubmit = (values: ServiceFormValues) => {
    onSave(values)
    onOpenChange(false)
  }

  const handleDelete = () => {
    if (onDelete && window.confirm("Bạn có chắc chắn muốn xóa mục này?")) {
      onDelete()
      onOpenChange(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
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
            <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)} className="hover:bg-white/20 text-white">
              <X className="w-5 h-5" />
            </Button>
          </div>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-gray-50">


            {/* Basic Info Section */}
            <ServiceSection title="Thông tin cơ bản" icon={Tag} gradient="from-blue-50 to-white">
              <div className="flex flex-col md:flex-row gap-6">
                {/* Image Upload Column */}
                <div className="w-full md:w-[180px] flex-shrink-0">
                  <Label className="text-sm font-medium text-gray-700 mb-2 block">Ảnh đại diện</Label>
                  <div
                    onClick={() => {
                      if (isDisabled) return
                      const input = document.querySelector(
                        'input[type="file"][data-key="service-image"]',
                      ) as HTMLInputElement
                      input?.click()
                    }}
                    className="relative border-2 border-dashed border-gray-300 rounded-xl bg-gray-50/50 hover:bg-blue-50/30 p-1 text-center cursor-pointer hover:border-blue-400 transition-all group aspect-square flex flex-col items-center justify-center overflow-hidden"
                  >
                    {isUploading ? (
                      <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
                    ) : form.watch("image") ? (
                      <div className="relative w-full h-full">
                        <img
                          src={form.watch("image") || ""}
                          alt="Preview"
                          className="w-full h-full object-cover rounded-lg"
                        />
                        {!isDisabled && (
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center">
                            <Upload className="w-6 h-6 text-white" />
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-4">
                        <div className="w-10 h-10 mb-2 bg-blue-100 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform shadow-sm">
                          <Upload className="w-5 h-5 text-blue-600" />
                        </div>
                        <p className="text-xs text-gray-600 font-medium">Tải ảnh</p>
                        <p className="text-[10px] text-gray-400 mt-0.5">Max 5MB</p>
                      </div>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      data-key="service-image"
                      onChange={(e) => handleFileChange(e.target.files?.[0])}
                      disabled={isDisabled}
                      className="hidden"
                    />
                  </div>
                </div>

                {/* Info Fields Column */}
                <div className="flex-1 space-y-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-700 mb-2 block">
                      Tên dịch vụ <span className="text-red-500 ml-1">*</span>
                    </Label>
                    <Input
                      {...form.register("name")}
                      disabled={isDisabled}
                      className={`bg-white border-gray-200 h-10 ${form.formState.errors.name ? "border-red-500" : ""}`}
                    />
                    {form.formState.errors.name && (
                      <p className="text-red-500 text-xs mt-1.5 flex items-center gap-1">⚠️ {form.formState.errors.name.message}</p>
                    )}
                  </div>

                  {mode !== "create" && (
                    <div>
                      <Label className="text-sm font-medium text-gray-700 mb-2 block">Mã dịch vụ</Label>
                      <Input {...form.register("code")} disabled className="bg-gray-50 border-gray-200 h-10" />
                    </div>
                  )}

                  <div>
                    <Label className="text-sm font-medium text-gray-700 mb-2 block">
                      Danh mục <span className="text-red-500 ml-1">*</span>
                    </Label>
                    <Controller
                      control={form.control}
                      name="service_type_id"
                      render={({ field }) => (
                        <Select
                          value={field.value ? String(field.value) : undefined}
                          onValueChange={(val) => field.onChange(Number(val))}
                          disabled={isDisabled}
                        >
                          <SelectTrigger
                            className={`${form.formState.errors.service_type_id ? "border-red-500" : ""
                              } bg-white border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 h-10 w-full`}
                          >
                            <SelectValue placeholder="Chọn danh mục" />
                          </SelectTrigger>
                          <SelectContent className="border border-gray-200">
                            {serviceTypes.map((item) => (
                              <SelectItem key={String(item.id)} value={String(item.id)}>
                                {item.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                    {form.formState.errors.service_type_id && (
                      <p className="text-red-500 text-xs mt-1.5 flex items-center gap-1">⚠️ {form.formState.errors.service_type_id.message}</p>
                    )}
                  </div>
                </div>
              </div>
            </ServiceSection>

            {/* Price & Quantity Section */}
            <ServiceSection title="Giá & Số lượng" icon={DollarSign} gradient="from-emerald-50 to-white">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-gray-700 mb-2 block">
                    Giá vốn (VNĐ)
                  </Label>
                  <Controller
                    control={form.control}
                    name="cost_price"
                    render={({ field }) => (
                      <NumberInput
                        value={field.value}
                        onChange={field.onChange}
                        isMoney
                        className={`bg-white border-gray-200 h-10 ${form.formState.errors.cost_price ? "border-red-500" : ""}`}
                      />
                    )}
                  />
                  {form.formState.errors.cost_price && (
                    <p className="text-red-500 text-xs mt-1.5 flex items-center gap-1">⚠️ {form.formState.errors.cost_price.message}</p>
                  )}
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-700 mb-2 block">
                    Giá dịch vụ (VNĐ) <span className="text-red-500 ml-1">*</span>
                  </Label>
                  <Controller
                    control={form.control}
                    name="sell_price"
                    render={({ field }) => (
                      <NumberInput
                        value={field.value}
                        onChange={field.onChange}
                        isMoney
                        className={`bg-white border-gray-200 h-10 ${form.formState.errors.sell_price ? "border-red-500" : ""}`}
                      />
                    )}
                  />
                  {form.formState.errors.sell_price && (
                    <p className="text-red-500 text-xs mt-1.5 flex items-center gap-1">⚠️ {form.formState.errors.sell_price.message}</p>
                  )}
                </div>
              </div>
            </ServiceSection>

            {/* Time & Sessions Section */}
            <ServiceSection title="Thời gian & Số buổi" icon={Clock} gradient="from-violet-50 to-white">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-gray-700 mb-2 block">
                    Thời gian phục vụ (phút) <span className="text-red-500 ml-1">*</span>
                  </Label>
                  <Controller
                    control={form.control}
                    name="process_time"
                    render={({ field }) => (
                      <Select
                        value={field.value ? String(field.value) : ""}
                        onValueChange={(value) => field.onChange(Number(value))}
                        disabled={isDisabled}
                      >
                        <SelectTrigger
                          className={`bg-white border-gray-200 h-10 ${form.formState.errors.process_time ? "border-red-500" : ""}`}
                        >
                          <SelectValue placeholder="Chọn thời gian" />
                        </SelectTrigger>
                        <SelectContent>
                          {SERVICE_TIME_OPTIONS.map((minutes) => (
                            <SelectItem key={minutes} value={String(minutes)}>
                              {minutes} phút
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  {form.formState.errors.process_time && (
                    <p className="text-red-500 text-xs mt-1.5 flex items-center gap-1">⚠️ {form.formState.errors.process_time.message}</p>
                  )}
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-700 mb-2 block">
                    Số buổi <span className="text-red-500 ml-1">*</span>
                  </Label>
                  <Controller
                    control={form.control}
                    name="unit_of_measure"
                    render={({ field }) => (
                      <NumberInput
                        value={field.value}
                        onChange={field.onChange}
                        className={`bg-white border-gray-200 h-10 ${form.formState.errors.unit_of_measure ? "border-red-500" : ""}`}
                      />
                    )}
                  />
                  {form.formState.errors.unit_of_measure && (
                    <p className="text-red-500 text-xs mt-1.5 flex items-center gap-1">⚠️ {form.formState.errors.unit_of_measure.message}</p>
                  )}
                </div>
              </div>
            </ServiceSection>

            {/* Description Section */}
            <ServiceSection title="Mô tả" icon={FileText} gradient="from-amber-50 to-white">
              <div>
                <Label className="text-sm font-medium text-gray-700 mb-2 block">Nội dung</Label>
                <Textarea
                  {...form.register("description")}
                  disabled={isDisabled}
                  className="bg-white border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 min-h-[80px] resize-none"
                />
              </div>
            </ServiceSection>

            {/* Status Section */}
            <ServiceSection title="Trạng thái" icon={Tag} gradient="from-blue-50 to-white">
              <div>
                <Label className="text-sm font-medium text-gray-700 mb-2 block">
                  Trạng thái <span className="text-red-500 ml-1">*</span>
                </Label>
                <Controller
                  control={form.control}
                  name="is_active"
                  render={({ field }) => (
                    <Select
                      value={String(field.value)}
                      onValueChange={(val) => field.onChange(val === "true")}
                      disabled={isDisabled}
                    >
                      <SelectTrigger
                        className={`bg-white border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 h-10 w-full`}
                      >
                        <SelectValue placeholder="Chọn trạng thái" />
                      </SelectTrigger>
                      <SelectContent className="border border-gray-200">
                        <SelectItem value="true">Hoạt động</SelectItem>
                        <SelectItem value="false">Tạm dừng</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            </ServiceSection>
          </div>

          <DialogFooter className="bg-white border-t p-6 flex justify-between items-center">
            <div>
              {mode === "edit" && onDelete && (
                <Button
                  variant="outline"
                  type="button"
                  onClick={handleDelete}
                  className="border-red-300 text-red-600 hover:bg-red-50 bg-transparent"
                >
                  Xóa
                </Button>
              )}
            </div>
            <div className="flex space-x-3">
              <Button variant="outline" type="button" onClick={() => onOpenChange(false)} className="border-gray-300 hover:bg-gray-50 bg-transparent">
                {mode === "view" ? "Đóng" : "Hủy"}
              </Button>
              {mode !== "view" && (
                <Button
                  type="submit"
                  className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-md"
                >
                  {mode === "create" ? "Tạo mới" : "Cập nhật"}
                </Button>
              )}
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
