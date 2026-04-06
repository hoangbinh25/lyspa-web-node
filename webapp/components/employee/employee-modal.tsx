"use client"

import { useMemo, useState, useEffect, useRef, type ReactNode } from "react"
import { X, User, Briefcase, Building2, MapPin, Phone, Mail } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { DateInputPicker } from "@/components/ui/date-input-picker"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { toast } from "sonner"
import { useAuth } from "@/contexts/auth-context"
import { useGetBranchList } from "@/queries/branches"
import type { IBranchDetailDto, IBranchListItem } from "@/lib/api/branch"
import { useGetListPosition } from "@/queries/position"
import type { IPositionListItem } from "@/lib/api/position"
import { useCreateEmployee, useUpdateEmployee, useUploadEmployeeImage } from "@/queries/employee"
import { queryClient } from "@/queries"
import { format } from "date-fns"
import { EmployeeStatus } from "@/lib/types/enum"

interface EmployeeModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  employee?: any
}

type BranchOption = IBranchDetailDto | IBranchListItem

const normalizeEmployeeStatus = (status?: number | null) => {
  return status === EmployeeStatus.Absence ? EmployeeStatus.Working : status
}

function EmployeeModalSection({
  icon,
  title,
  description,
  children,
}: {
  icon: ReactNode
  title: string
  description?: string
  children: ReactNode
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="flex items-start gap-3 border-b border-slate-100 bg-slate-50 px-4 py-3">
        <div className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg bg-white text-slate-600 shadow-sm">
          {icon}
        </div>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          {description ? (
            <p className="mt-0.5 text-xs text-slate-500">{description}</p>
          ) : null}
        </div>
      </div>
      <div className="px-4 py-4">
        {children}
      </div>
    </section>
  )
}

function EmployeeField({
  label,
  required = false,
  optionalText,
  children,
}: {
  label: string
  required?: boolean
  optionalText?: string
  children: ReactNode
}) {
  return (
    <div className="space-y-2">
      <Label className="text-[13px] font-semibold text-slate-800">
        {label}
        {required ? <span className="text-red-500"> *</span> : null}
        {optionalText ? <span className="font-medium text-slate-400"> {optionalText}</span> : null}
      </Label>
      {children}
    </div>
  )
}

function EmployeeStaticValue({ value }: { value: ReactNode }) {
  return (
    <div className="flex min-h-10 items-center rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-800">
      {value}
    </div>
  )
}

export function EmployeeModal({ open, onOpenChange, employee }: EmployeeModalProps) {
  const { user } = useAuth()
  const isAdmin = user?.role === "Admin"
  const [formData, setFormData] = useState<any>({})
  const [loginData, setLoginData] = useState({ account: "", password: "" })
  const avatarInputRef = useRef<HTMLInputElement | null>(null)
  const { data: branches } = useGetBranchList({ page_size: 50 })
  const branchesData = useMemo<BranchOption[]>(() => {
    return (branches?.pages ?? []).flatMap((page) => (Array.isArray(page.items) ? (page.items as BranchOption[]) : []))
  }, [branches])
  const {
    data: positions,
    isError: isPositionListUnavailable,
  } = useGetListPosition()

  const avatarInitial = formData?.full_name?.trim()?.[0]?.toUpperCase() || "?"
  const positionItems = positions?.items ?? []
  const isPositionOptional = isPositionListUnavailable || positionItems.length === 0
  const { mutate: createEmployee, isPending: isCreating } = useCreateEmployee()
  const { mutate: updateEmployee, isPending: isUpdating } = useUpdateEmployee()
  const { mutate: uploadEmployeeAvatar, isPending: isUploadingAvatar } = useUploadEmployeeImage()

  const resizeToSquare160 = async (file: File): Promise<File> => {
    const url = URL.createObjectURL(file)
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new window.Image()
        image.onload = () => resolve(image)
        image.onerror = reject
        image.src = url
      })

      const side = Math.min(img.width, img.height)
      const sx = Math.max(0, (img.width - side) / 2)
      const sy = Math.max(0, (img.height - side) / 2)

      const canvas = document.createElement("canvas")
      canvas.width = 160
      canvas.height = 160
      const ctx = canvas.getContext("2d")!
      ctx.imageSmoothingQuality = "high"
      ctx.drawImage(img, sx, sy, side, side, 0, 0, 160, 160)

      const type = file.type && file.type.startsWith("image/") ? file.type : "image/jpeg"
      const blob: Blob = await new Promise((resolve) =>
        canvas.toBlob((b) => resolve(b as Blob), type, 0.92),
      )

      const parts = file.name.split(".")
      const ext = parts.length > 1 ? "." + parts.pop() : ""
      const base = parts.join(".")
      const processedName = `${base}-160x160${ext || (type.includes("png") ? ".png" : ".jpg")}`

      return new File([blob], processedName, { type })
    } finally {
      URL.revokeObjectURL(url)
    }
  }

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!employee?.id) {
      toast.error("Vui lòng lưu nhân viên trước khi cập nhật ảnh")
      event.target.value = ""
      return
    }
    try {
      const processedFile = await resizeToSquare160(file)
      uploadEmployeeAvatar(
        { employeeId: employee.id, file: processedFile },
        {
          onSuccess: (data) => {
            const nextAvatarUrl = data?.avatar_url
            if (!nextAvatarUrl) {
              toast.error("Không lấy được ảnh vừa tải lên")
              return
            }
            setFormData((prev: any) => ({ ...prev, avatar: nextAvatarUrl }))
            toast.success("Đã cập nhật ảnh nhân viên")
            queryClient.invalidateQueries({ queryKey: ["employee-detail", employee.id] })
            queryClient.invalidateQueries({ queryKey: ["employee-list"] })
          },
          onError: () => {
            toast.error("Tải ảnh thất bại")
          },
        },
      )
    } finally {
      event.target.value = ""
    }
  }

  useEffect(() => {
    if (employee) {
      setFormData({
        ...employee,
        employee_status: normalizeEmployeeStatus(employee?.employee_status) ?? EmployeeStatus.Working,
        address_line:
          employee?.address_line ??
          employee?.address ??
          "",
        address:
          employee?.address ??
          employee?.address_line ??
          "",
        branch_ids:
          employee?.branches?.map((branch: any) => Number(branch.id)) ?? [],
        payrollBranchId:
          typeof employee?.payrollBranchId === "number"
            ? employee.payrollBranchId
            : typeof employee?.payroll_branch_id === "number"
              ? employee.payroll_branch_id
              : null,
      })
      setLoginData((prev) => ({
        ...prev,
        account: employee.email || employee.code || "",
      }))
    } else {
      setFormData({
        is_active: true,
        employee_status: EmployeeStatus.Working,
      })
      setLoginData({ account: "", password: "" })
    }
  }, [employee, open])

  useEffect(() => {
    if (!open || employee || branchesData.length === 0) return
    setFormData((prev: any) => {
      if (Array.isArray(prev.branch_ids) && prev.branch_ids.length > 0) {
        return prev
      }
      const firstBranchId = branchesData[0]?.id
      if (!Number.isFinite(firstBranchId)) return prev
      return {
        ...prev,
        branch_ids: [firstBranchId],
        payrollBranchId: Number.isFinite(prev.payrollBranchId)
          ? prev.payrollBranchId
          : firstBranchId,
      }
    })
  }, [branchesData, employee, open])

  useEffect(() => {
    setLoginData((prev) => ({
      ...prev,
      account: formData?.email || formData?.code || prev.account,
    }))
  }, [formData?.email, formData?.code])

  const selectedBranches = useMemo(() => {
    if (!Array.isArray(formData?.branch_ids) || branchesData.length === 0) {
      return []
    }
    return branchesData
      .filter((branch) => formData.branch_ids.includes(branch.id))
      .map((branch) => branch.branch_name)
  }, [formData?.branch_ids, branchesData])

  const toggleWorkBranch = (branchId: number) => {
    setFormData((prev: any) => {
      const current = Array.isArray(prev.branch_ids) ? prev.branch_ids : []
      const next = current.includes(branchId)
        ? current.filter((id: number) => id !== branchId)
        : [...current, branchId]
      return {
        ...prev,
        branch_ids: next,
        payrollBranchId: prev.payrollBranchId && !next.includes(prev.payrollBranchId) ? null : prev.payrollBranchId,
      }
    })
  }

  useEffect(() => {
    if (!Array.isArray(formData?.branch_ids) || formData.branch_ids.length === 0) {
      return
    }

    const normalizedBranchIds = formData.branch_ids.map((id: number) => Number(id))
    if (
      formData.payrollBranchId &&
      !normalizedBranchIds.includes(Number(formData.payrollBranchId))
    ) {
      setFormData((prev: any) => ({
        ...prev,
        payrollBranchId: null,
      }))
    }
  }, [formData?.branch_ids, formData?.payrollBranchId])

  const handleSave = () => {
    const branchIds = Array.isArray(formData.branch_ids) ? formData.branch_ids : []
    const payrollBranchId =
      typeof formData.payrollBranchId === "number" ? formData.payrollBranchId : null
    const normalizedFullName = String(formData.full_name || "").trim()
    const normalizedPhoneNumber = String(formData.phone_number || "").trim()
    const normalizedAddressLine = String(formData.address_line || formData.address || "").trim()

    if (payrollBranchId && !branchIds.includes(payrollBranchId)) {
      toast.error("Chi nhánh trả lương phải nằm trong chi nhánh làm việc.")
      return
    }

    const payload = {
      full_name: normalizedFullName,
      phone_number: normalizedPhoneNumber,
      email: formData.email || undefined,
      avatar: formData.avatar || undefined,
      address_line: normalizedAddressLine || undefined,
      ward: formData.ward?.trim() || undefined,
      district: formData.district?.trim() || undefined,
      city: formData.city?.trim() || undefined,
      started_date: formData.started_date || null,
      is_active: Boolean(formData.is_active ?? true),
      employee_status: Number(formData.employee_status ?? 0),
      position_id: Number(formData.position_id ?? 0),
      role: Number(formData.role ?? 1),
      branch_ids: branchIds,
      payroll_branch_id: payrollBranchId,
      password: loginData.password || "",
    }

    if (!payload.full_name || !payload.phone_number || !payload.address_line) {
      toast.error("Vui lòng nhập đầy đủ Họ tên, Số điện thoại và Địa chỉ.")
      return
    }

    const onSuccess = (response: any) => {
      const apiErrorMessage =
        response?.errorMessage ||
        response?.error_message ||
        response?.response?.data?.errorMessage ||
        response?.response?.data?.error_message

      if (
        response?.isSuccess === false ||
        response?.is_success === false ||
        apiErrorMessage
      ) {
        toast.error(apiErrorMessage || "Lưu thông tin nhân viên thất bại")
        return
      }

      toast.success("Đã lưu thông tin nhân viên thành công")
      onOpenChange(false)
      queryClient.invalidateQueries({ queryKey: ["employee-list"] })
    }

    const onError = (error: any) => {
      toast.error(error?.message || "Lưu thông tin nhân viên thất bại")
    }

    if (employee?.id) {
      updateEmployee({ id: employee.id, ...payload }, { onSuccess, onError })
    } else {
      createEmployee(payload, { onSuccess, onError })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="flex h-[min(88vh,820px)] w-[min(95vw,1120px)] !max-w-[min(95vw,1120px)] flex-col gap-0 overflow-hidden border border-slate-200 bg-white p-0 shadow-xl"
        showCloseButton={false}
      >
        <DialogHeader className="border-b border-slate-200 px-5 py-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-emerald-600 p-2.5 shadow-sm">
                <User className="h-5 w-5 text-white" />
              </div>
              <div>
                <DialogTitle className="text-xl font-semibold text-slate-900">
                  {employee ? "Cập nhật nhân viên" : "Thêm mới nhân viên"}
                </DialogTitle>
                <p className="mt-0.5 text-sm text-slate-500">
                  Hồ sơ nhân viên và phân quyền truy cập.
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="mt-0.5 h-8 w-8 p-0 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        <Tabs defaultValue="info" className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-3">
            <TabsList className="grid h-10 w-full max-w-[360px] grid-cols-2 rounded-xl bg-slate-100 p-1">
              <TabsTrigger
                value="info"
                className="rounded-lg text-sm font-medium data-[state=active]:bg-white data-[state=active]:shadow-sm"
              >
                Thông tin
              </TabsTrigger>
              <TabsTrigger
                value="salary"
                className="rounded-lg text-sm font-medium data-[state=active]:bg-white data-[state=active]:shadow-sm"
              >
                Thiết lập lương
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent
            value="info"
            className="mt-0 min-h-0 flex-1 overflow-y-auto bg-slate-50/60 px-5 py-4 data-[state=active]:block"
          >
            <div className="grid min-h-full items-start gap-6 xl:grid-cols-[236px_minmax(0,1fr)]">
              <aside className="space-y-4 xl:sticky xl:top-0">
                <EmployeeModalSection
                  icon={<User className="h-4 w-4" />}
                  title="Ảnh và truy cập"
                  description="Ảnh đại diện và tài khoản đăng nhập của nhân viên."
                >
                  <div className="space-y-4">
                    <button
                      type="button"
                      className="flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center transition hover:border-blue-400 hover:bg-blue-50/50"
                      onClick={() => avatarInputRef.current?.click()}
                    >
                      <Avatar className="h-20 w-20 shadow-sm">
                        <AvatarImage src={formData.avatar || ""} />
                        <AvatarFallback className="bg-blue-600 text-xl font-semibold text-white">
                          {avatarInitial}
                        </AvatarFallback>
                      </Avatar>
                      <p className="mt-3 text-sm font-semibold text-slate-800">Ảnh đại diện</p>
                      <p className="mt-1 text-xs text-slate-500">Nhấn để chọn hoặc thay đổi ảnh</p>
                    </button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => avatarInputRef.current?.click()}
                      disabled={isUploadingAvatar}
                      className="h-9 w-full border-blue-200 bg-white text-blue-600 hover:bg-blue-50"
                    >
                      {isUploadingAvatar ? "Đang tải..." : "Chọn ảnh"}
                    </Button>
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarUpload}
                      className="hidden"
                    />

                    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                      <EmployeeField label="Tài khoản">
                        <EmployeeStaticValue value={loginData.account || formData.phone_number || "Chưa có tài khoản"} />
                      </EmployeeField>
                      <EmployeeField label={isAdmin ? "Mật khẩu mới" : "Mật khẩu"}>
                        <Input
                          placeholder={isAdmin ? "Nhập mật khẩu mới" : "Chỉ admin được reset"}
                          type="password"
                          className="h-10 border-slate-200 bg-white"
                          value={loginData.password}
                          onChange={(e) =>
                            setLoginData((prev) => ({ ...prev, password: e.target.value }))
                          }
                          disabled={!isAdmin}
                        />
                      </EmployeeField>
                      {!isAdmin ? (
                        <p className="text-xs leading-5 text-slate-500">
                          Liên hệ quản trị viên để đặt lại mật khẩu.
                        </p>
                      ) : null}
                    </div>
                  </div>
                </EmployeeModalSection>
              </aside>

              <div className="space-y-4 pr-1">
                <div className="grid gap-4 xl:grid-cols-[minmax(0,1.18fr)_minmax(0,0.82fr)]">
                  <EmployeeModalSection
                    icon={<User className="h-4 w-4" />}
                    title="Thông tin cá nhân"
                    description="Các trường định danh và liên hệ chính."
                  >
                    <div className="grid gap-3 md:grid-cols-2">
                      <EmployeeField label="Mã nhân viên">
                        <EmployeeStaticValue value={employee?.code || "Mã tự động"} />
                      </EmployeeField>
                      <EmployeeField label="Tên nhân viên" required>
                        <Input
                          placeholder="Nhập tên nhân viên"
                          className="h-10 border-slate-200 bg-white"
                          value={formData.full_name || ""}
                          onChange={(e) =>
                            setFormData((prev: any) => ({ ...prev, full_name: e.target.value }))
                          }
                        />
                      </EmployeeField>
                      <EmployeeField label="Số điện thoại" required>
                        <div className="relative">
                          <Phone className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                          <Input
                            placeholder="Nhập số điện thoại"
                            className="h-10 border-slate-200 bg-white pl-9"
                            value={formData.phone_number || ""}
                            onChange={(e) =>
                              setFormData((prev: any) => ({ ...prev, phone_number: e.target.value }))
                            }
                          />
                        </div>
                      </EmployeeField>
                      <EmployeeField label="Email">
                        <div className="relative">
                          <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                          <Input
                            placeholder="Email"
                            type="email"
                            className="h-10 border-slate-200 bg-white pl-9"
                            value={formData.email || ""}
                            onChange={(e) =>
                              setFormData((prev: any) => ({ ...prev, email: e.target.value }))
                            }
                          />
                        </div>
                      </EmployeeField>
                      <EmployeeField label="Giới tính">
                        <RadioGroup
                          value={formData.gender || "male"}
                          onValueChange={(value) =>
                            setFormData((prev: any) => ({ ...prev, gender: value }))
                          }
                          className="flex h-10 items-center gap-5 rounded-xl border border-slate-200 bg-white px-3"
                        >
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="male" id="male" className="border-slate-300" />
                            <Label htmlFor="male" className="cursor-pointer text-sm font-medium text-slate-700">
                              Nam
                            </Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="female" id="female" className="border-slate-300" />
                            <Label htmlFor="female" className="cursor-pointer text-sm font-medium text-slate-700">
                              Nữ
                            </Label>
                          </div>
                        </RadioGroup>
                      </EmployeeField>
                      <EmployeeField label="Ngày sinh">
                        <DateInputPicker
                          value={formData.birthday ? new Date(formData.birthday) : null}
                          onChange={(date) =>
                            setFormData((prev: any) => ({
                              ...prev,
                              birthday: date ? format(date, "yyyy-MM-dd") : "",
                            }))
                          }
                          inputClassName="h-10 w-full justify-between border-slate-200 bg-white"
                        />
                      </EmployeeField>
                    </div>
                  </EmployeeModalSection>

                  <EmployeeModalSection
                    icon={<Briefcase className="h-4 w-4" />}
                    title="Công việc và trạng thái"
                    description="Chức danh, ngày bắt đầu và quyền trạng thái."
                  >
                    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-1">
                      <EmployeeField label="Chức danh" optionalText="(không bắt buộc)">
                        <Select
                          value={formData.position_id?.toString() || ""}
                          onValueChange={(value) =>
                            setFormData((prev: any) => ({ ...prev, position_id: Number(value) }))
                          }
                          disabled={isPositionOptional}
                        >
                          <SelectTrigger className="h-10 w-full border-slate-200 bg-white">
                            <SelectValue
                              placeholder={
                                isPositionOptional
                                  ? "Chưa thiết lập chức danh"
                                  : "Chọn chức danh"
                              }
                            />
                          </SelectTrigger>
                          <SelectContent>
                            {positionItems.map((position: IPositionListItem) => (
                              <SelectItem key={position.id} value={position.id.toString()}>
                                {position.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </EmployeeField>
                      <EmployeeField label="Ngày bắt đầu làm việc">
                        <DateInputPicker
                          value={formData.started_date ? new Date(formData.started_date) : null}
                          onChange={(date) =>
                            setFormData((prev: any) => ({
                              ...prev,
                              started_date: date ? format(date, "yyyy-MM-dd") : "",
                            }))
                          }
                          inputClassName="h-10 w-full justify-between border-slate-200 bg-white"
                        />
                      </EmployeeField>
                      <EmployeeField label="Trạng thái làm việc">
                        <Select
                          value={String(formData.employee_status ?? EmployeeStatus.Working)}
                          onValueChange={(value) =>
                            setFormData((prev: any) => ({
                              ...prev,
                              employee_status: Number(value),
                            }))
                          }
                        >
                          <SelectTrigger className="h-10 w-full border-slate-200 bg-white">
                            <SelectValue placeholder="Chọn trạng thái" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value={String(EmployeeStatus.Working)}>
                              Đang làm việc
                            </SelectItem>
                            <SelectItem value={String(EmployeeStatus.Resigned)}>
                              Đã nghỉ việc
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </EmployeeField>
                      <EmployeeField label="Tình trạng tài khoản">
                        <Select
                          value={String(Boolean(formData.is_active ?? true))}
                          onValueChange={(value) =>
                            setFormData((prev: any) => ({
                              ...prev,
                              is_active: value === "true",
                            }))
                          }
                        >
                          <SelectTrigger className="h-10 w-full border-slate-200 bg-white">
                            <SelectValue placeholder="Chọn tình trạng" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="true">Hoạt động</SelectItem>
                            <SelectItem value="false">Ngưng hoạt động</SelectItem>
                          </SelectContent>
                        </Select>
                      </EmployeeField>
                    </div>
                    {isPositionOptional ? (
                      <p className="mt-3 text-xs leading-5 text-amber-600">
                        Chưa có danh sách chức danh hoặc tài khoản hiện tại không có quyền xem. Bạn vẫn có thể lưu nhân viên.
                      </p>
                    ) : null}
                  </EmployeeModalSection>
                </div>

                <div className="grid gap-4 xl:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)]">
                  <EmployeeModalSection
                    icon={<Building2 className="h-4 w-4" />}
                    title="Chi nhánh làm việc"
                    description="Thiết lập nơi làm việc và chi nhánh trả lương."
                  >
                    <div className="grid gap-3 md:grid-cols-2">
                      <EmployeeField label="Chi nhánh trả lương">
                        <Select
                          value={formData.payrollBranchId?.toString() || ""}
                          onValueChange={(value) =>
                            setFormData((prev: any) => {
                              const nextId = value ? Number(value) : null
                              const nextBranchIds = Array.isArray(prev.branch_ids)
                                ? prev.branch_ids.includes(nextId)
                                  ? prev.branch_ids
                                  : nextId
                                    ? [...prev.branch_ids, nextId]
                                    : prev.branch_ids
                                : nextId
                                  ? [nextId]
                                  : []
                              return {
                                ...prev,
                                payrollBranchId: nextId,
                                branch_ids: nextBranchIds,
                              }
                            })
                          }
                        >
                          <SelectTrigger className="h-10 w-full border-slate-200 bg-white">
                            <SelectValue placeholder="Chọn chi nhánh" />
                          </SelectTrigger>
                          <SelectContent>
                            {branchesData
                              .filter((branch) =>
                                Array.isArray(formData.branch_ids) && formData.branch_ids.length > 0
                                  ? formData.branch_ids.includes(branch.id)
                                  : true,
                              )
                              .map((branch) => (
                                <SelectItem key={branch.id} value={branch.id.toString()}>
                                  {branch.branch_name}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                      </EmployeeField>
                      <EmployeeField label="Chi nhánh đã chọn">
                        <EmployeeStaticValue value={selectedBranches.length ? `${selectedBranches.length} chi nhánh` : "Chưa chọn"} />
                      </EmployeeField>
                    </div>

                    <div className="mt-4 flex min-h-11 flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
                      {selectedBranches.length > 0 ? (
                        selectedBranches.map((branch) => (
                          <Badge
                            key={branch}
                            className="border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-50"
                          >
                            {branch}
                          </Badge>
                        ))
                      ) : (
                        <span className="text-sm text-slate-500">Chưa chọn chi nhánh làm việc</span>
                      )}
                    </div>

                    <div className="mt-4 grid gap-2 sm:grid-cols-2">
                      {branchesData.map((branch) => {
                        const isSelected = Array.isArray(formData.branch_ids)
                          ? formData.branch_ids.includes(branch.id)
                          : false
                        return (
                          <button
                            key={branch.id}
                            type="button"
                            onClick={() => toggleWorkBranch(branch.id)}
                            className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-sm transition ${
                              isSelected
                                ? "border-blue-400 bg-blue-50 text-blue-700"
                                : "border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-slate-50"
                            }`}
                          >
                            <span className="truncate">{branch.branch_name}</span>
                            <span
                              className={`h-2.5 w-2.5 rounded-full ${
                                isSelected ? "bg-blue-500" : "bg-slate-300"
                              }`}
                            />
                          </button>
                        )
                      })}
                    </div>
                  </EmployeeModalSection>

                  <EmployeeModalSection
                    icon={<MapPin className="h-4 w-4" />}
                    title="Địa chỉ và bổ sung"
                    description="Địa chỉ liên hệ và ghi chú nội bộ."
                  >
                    <div className="grid gap-3 md:grid-cols-2">
                      <EmployeeField label="Số CMND/CCCD">
                        <Input
                          placeholder="Nhập số CMND/CCCD"
                          className="h-10 border-slate-200 bg-white"
                          value={formData.id_number || ""}
                          onChange={(e) =>
                            setFormData((prev: any) => ({ ...prev, id_number: e.target.value }))
                          }
                        />
                      </EmployeeField>
                      <EmployeeField label="Facebook">
                        <Input
                          placeholder="Facebook"
                          className="h-10 border-slate-200 bg-white"
                          value={formData.facebook || ""}
                          onChange={(e) =>
                            setFormData((prev: any) => ({ ...prev, facebook: e.target.value }))
                          }
                        />
                      </EmployeeField>
                      <EmployeeField label="Tỉnh / thành phố">
                        <Input
                          placeholder="Nhập tỉnh hoặc thành phố"
                          className="h-10 border-slate-200 bg-white"
                          value={formData.city || ""}
                          onChange={(e) =>
                            setFormData((prev: any) => ({ ...prev, city: e.target.value }))
                          }
                        />
                      </EmployeeField>
                      <EmployeeField label="Quận / huyện">
                        <Input
                          placeholder="Nhập quận hoặc huyện"
                          className="h-10 border-slate-200 bg-white"
                          value={formData.district || ""}
                          onChange={(e) =>
                            setFormData((prev: any) => ({ ...prev, district: e.target.value }))
                          }
                        />
                      </EmployeeField>
                      <EmployeeField label="Phường / xã">
                        <Input
                          placeholder="Nhập phường, xã hoặc thị trấn"
                          className="h-10 border-slate-200 bg-white"
                          value={formData.ward || ""}
                          onChange={(e) =>
                            setFormData((prev: any) => ({ ...prev, ward: e.target.value }))
                          }
                        />
                      </EmployeeField>
                    </div>

                    <div className="mt-4 space-y-3">
                      <EmployeeField label="Địa chỉ" required>
                        <Textarea
                          placeholder="Số nhà, tên đường, tòa nhà..."
                          className="min-h-[88px] resize-none border-slate-200 bg-white"
                          value={formData.address_line || formData.address || ""}
                          onChange={(e) =>
                            setFormData((prev: any) => ({
                              ...prev,
                              address_line: e.target.value,
                              address: e.target.value,
                            }))
                          }
                        />
                      </EmployeeField>
                      <EmployeeField label="Ghi chú">
                        <Textarea
                          placeholder="Nhập ghi chú..."
                          className="min-h-[88px] resize-none border-slate-200 bg-white"
                          value={formData.note || ""}
                          onChange={(e) =>
                            setFormData((prev: any) => ({ ...prev, note: e.target.value }))
                          }
                        />
                      </EmployeeField>
                    </div>
                  </EmployeeModalSection>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent
            value="salary"
            className="mt-0 flex-1 overflow-y-auto px-5 py-4 data-[state=active]:block"
          >
            <div className="flex min-h-[320px] items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center">
              <div>
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white shadow-sm">
                  <span className="text-3xl">💰</span>
                </div>
                <p className="text-sm font-semibold text-slate-700">Thiết lập lương sẽ được cập nhật sau</p>
                <p className="mt-1 text-sm text-slate-500">
                  Tạm thời giữ nguyên tab này để không thay đổi luồng thao tác hiện tại.
                </p>
              </div>
            </div>
          </TabsContent>
        </Tabs>

        <div className="flex justify-end gap-3 border-t border-slate-200 bg-slate-50 px-5 py-4">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="border-slate-300 bg-white hover:bg-slate-100"
          >
            Hủy
          </Button>
          <Button
            onClick={handleSave}
            disabled={isCreating || isUpdating}
            className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
          >
            {isCreating || isUpdating ? "Đang lưu..." : "Lưu thay đổi"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
