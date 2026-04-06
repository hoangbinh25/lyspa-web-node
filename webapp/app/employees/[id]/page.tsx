"use client"

import type React from "react"
import { useRef, useState } from "react"
import { useGetEmployeeDetail, useUpdateEmployee, useUploadEmployeeImage } from "@/queries/employee"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  ArrowLeft,
  User,
  ShoppingCart,
  Users,
  DollarSign,
  Package,
  CreditCard,
  Mail,
  Phone,
  Building,
  Calendar,
  Briefcase,
  Edit,
  TrendingUp,
} from "lucide-react"
import Image from "next/image"
import { format } from "date-fns"
import { EmployeeModal } from "@/components/employee/employee-modal"
import { toast } from "sonner"
import { queryClient } from "@/queries"

const EmployeeStatusLabel = {
  0: "Đang làm",
  1: "Nghỉ việc",
  2: "Tạm nghỉ",
} as const

const RoleLabel = {
  0: "Nhân viên",
  1: "Quản lý",
  2: "Admin",
  3: "Kế toán",
  4: "Chủ cửa hàng",
} as const

const TARGET_SIZE = 160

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
    canvas.width = TARGET_SIZE
    canvas.height = TARGET_SIZE
    const ctx = canvas.getContext("2d")!
    ctx.imageSmoothingQuality = "high"
    ctx.drawImage(img, sx, sy, side, side, 0, 0, TARGET_SIZE, TARGET_SIZE)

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


export default function EmployeeDetailPage() {
  const params = useParams()
  const router = useRouter()
  const employeeId = params.id ? Number(params.id) : undefined

  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const avatarInputRef = useRef<HTMLInputElement | null>(null)

  const { data: employee, isLoading, error } = useGetEmployeeDetail(employeeId)
  const { mutate: uploadEmployeeImage, isPending: isUploadingImage } = useUploadEmployeeImage()
  const { mutate: updateEmployee, isPending: isUpdatingEmployee } = useUpdateEmployee()

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file || !employeeId) return
    const processedFile = await resizeToSquare160(file)
    uploadEmployeeImage(
      { employeeId, file: processedFile },
      {
        onSuccess: (data) => {
          const nextAvatarUrl = data?.avatar_url || ""
          if (!nextAvatarUrl || !employee) {
            toast.error("Không lấy được ảnh vừa tải lên")
            return
          }
          updateEmployee(
            {
              id: employeeId,
              full_name: employee.full_name,
              phone_number: employee.phone_number,
              email: employee.email,
              avatar: nextAvatarUrl,
              started_date: employee.started_date,
              is_active: employee.is_active,
              employee_status: employee.employee_status,
              position_id: employee.position_id,
              role: employee.role,
              branch_ids: employee.branches?.map((branch) => branch.id) || [],
              payroll_branch_id: null,
              password: "",
            },
            {
              onSuccess: () => {
                toast.success("Đã cập nhật ảnh nhân viên")
                queryClient.invalidateQueries({ queryKey: ["employee-detail", employeeId] })
              },
              onError: () => {
                toast.error("Cập nhật ảnh thất bại")
              },
            },
          )
        },
        onError: () => {
          toast.error("Tải ảnh thất bại")
        },
      },
    )
    event.target.value = ""
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Đang tải thông tin nhân viên...</p>
        </div>
      </div>
    )
  }

  if (error || !employee) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Card className="p-6 max-w-md">
          <div className="text-center">
            <User className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Không tìm thấy nhân viên</h2>
            <p className="text-muted-foreground mb-4">Nhân viên không tồn tại hoặc đã bị xóa.</p>
            <Button onClick={() => router.push("/employees")}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Quay lại danh sách
            </Button>
          </div>
        </Card>
      </div>
    ) 
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-4">
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={() => router.push("/employees")} className="gap-2">
            <ArrowLeft className="w-4 h-4" />
            Quay lại
          </Button>
          <Button
            size="sm"
            onClick={() => setIsEditModalOpen(true)}
            className="bg-blue-600 hover:bg-blue-700 gap-2 shadow-sm"
          >
            <Edit className="w-4 h-4" />
            Chỉnh sửa
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-4">
          <div className="space-y-4">
            {/* Profile Card */}
            <Card className="p-5 bg-white shadow-md hover:shadow-lg transition-shadow">
              <div className="flex flex-col items-center text-center">
                <div className="w-24 h-24 relative rounded-full overflow-hidden bg-gradient-to-br from-blue-500 to-indigo-600 mb-3 ring-4 ring-blue-100">
                  {employee.avatar ? (
                    <Image
                      src={employee.avatar}
                      alt={employee.full_name}
                      fill
                      className="object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <span className="text-3xl font-bold text-white">
                        {employee.full_name?.trim()?.[0]?.toUpperCase() || "?"}
                      </span>
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-center gap-2 mb-3">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => avatarInputRef.current?.click()}
                    disabled={isUploadingImage || isUpdatingEmployee}
                    className="h-8"
                  >
                    {isUploadingImage || isUpdatingEmployee ? "Đang tải..." : "Cập nhật ảnh"}
                  </Button>
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                </div>
                <h2 className="text-lg font-bold text-gray-900 mb-1">{employee.full_name}</h2>
                <p className="text-xs text-gray-500 mb-3">Mã: {employee.code}</p>
                <div className="flex flex-wrap gap-2 justify-center mb-4">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold shadow-sm ${
                      employee.employee_status === 0
                        ? "bg-emerald-500 text-white"
                        : employee.employee_status === 1
                          ? "bg-red-500 text-white"
                          : "bg-amber-500 text-white"
                    }`}
                  >
                    {EmployeeStatusLabel[employee.employee_status as keyof typeof EmployeeStatusLabel]}
                  </span>
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-500 text-white shadow-sm">
                    {RoleLabel[employee.role as keyof typeof RoleLabel]}
                  </span>
                </div>

                <div className="w-full space-y-3 pt-4 border-t border-gray-200">
                  <InfoRow icon={<Briefcase className="w-4 h-4" />} label="Chức vụ" value={employee.position_name} />
                  <InfoRow icon={<Phone className="w-4 h-4" />} label="Điện thoại" value={employee.phone_number} />
                  <InfoRow icon={<Mail className="w-4 h-4" />} label="Email" value={employee.email} />
                  <InfoRow
                    icon={<Calendar className="w-4 h-4" />}
                    label="Ngày vào làm"
                    value={employee.started_date ? format(new Date(employee.started_date), "dd/MM/yyyy") : "Chưa có"}
                  />
                </div>
              </div>
            </Card>

            <Card className="p-4 bg-white shadow-md hover:shadow-lg transition-shadow">
              <div className="flex items-center gap-2 mb-3">
                <div className="p-1.5 bg-purple-100 rounded-lg">
                  <Building className="w-4 h-4 text-purple-600" />
                </div>
                <h3 className="font-semibold text-sm text-gray-900">Chi nhánh</h3>
              </div>
              <div className="space-y-2">
                {employee.branches && employee.branches.length > 0 ? (
                  employee.branches.map((branch) => (
                    <div
                      key={branch.id}
                      className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg p-3 border border-purple-200"
                    >
                      <p className="text-xs font-semibold text-gray-900">{branch.branch_name}</p>
                      {branch.address && <p className="text-xs text-gray-600 mt-1">{branch.address}</p>}
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-gray-500">Chưa có chi nhánh</p>
                )}
              </div>
            </Card>
          </div>

          <div className="space-y-4">
            {/* Overview Statistics - colorful cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Card className="p-5 bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-lg hover:shadow-xl transition-all hover:scale-105">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="text-sm font-medium mb-1 opacity-90">Tổng doanh thu</p>
                    <p className="text-2xl font-bold mb-2">{employee.total_revenue.toLocaleString("vi-VN")}đ</p>
                    <p className="text-xs opacity-80">Từ {employee.total_orders} đơn hàng</p>
                  </div>
                  <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                    <DollarSign className="w-6 h-6" />
                  </div>
                </div>
              </Card>

              <Card className="p-5 bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-lg hover:shadow-xl transition-all hover:scale-105">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="text-sm font-medium mb-1 opacity-90">Đơn hàng</p>
                    <p className="text-2xl font-bold mb-2">{employee.total_orders}</p>
                    <p className="text-xs opacity-80">Đơn tham gia</p>
                  </div>
                  <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                    <ShoppingCart className="w-6 h-6" />
                  </div>
                </div>
              </Card>

              <Card className="p-5 bg-gradient-to-br from-violet-500 to-violet-600 text-white shadow-lg hover:shadow-xl transition-all hover:scale-105">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="text-sm font-medium mb-1 opacity-90">Khách hàng</p>
                    <p className="text-2xl font-bold mb-2">{employee.customer_count}</p>
                    <p className="text-xs opacity-80">{employee.customer_order_count} đơn có khách</p>
                  </div>
                  <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                    <Users className="w-6 h-6" />
                  </div>
                </div>
              </Card>
            </div>

            <Card className="p-5 bg-white shadow-md hover:shadow-lg transition-shadow">
              <div className="flex items-center gap-2 mb-4">
                <div className="p-1.5 bg-blue-100 rounded-lg">
                  <TrendingUp className="w-4 h-4 text-blue-600" />
                </div>
                <h3 className="font-semibold text-sm text-gray-900">Thống kê sản phẩm/dịch vụ</h3>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-gradient-to-br from-blue-50 to-blue-100/50 rounded-xl p-4 border border-blue-200 shadow-sm">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="p-1.5 bg-blue-500 rounded-lg">
                      <Briefcase className="w-3.5 h-3.5 text-white" />
                    </div>
                    <p className="text-xs font-medium text-blue-900">Dịch vụ</p>
                  </div>
                  <p className="text-2xl font-bold text-blue-700">{employee.total_service_qty}</p>
                  <p className="text-xs text-blue-600 mt-1">lượt dịch vụ</p>
                </div>

                <div className="bg-gradient-to-br from-emerald-50 to-emerald-100/50 rounded-xl p-4 border border-emerald-200 shadow-sm">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="p-1.5 bg-emerald-500 rounded-lg">
                      <Package className="w-3.5 h-3.5 text-white" />
                    </div>
                    <p className="text-xs font-medium text-emerald-900">Sản phẩm</p>
                  </div>
                  <p className="text-2xl font-bold text-emerald-700">{employee.total_product_qty}</p>
                  <p className="text-xs text-emerald-600 mt-1">sản phẩm</p>
                </div>

                <div className="bg-gradient-to-br from-violet-50 to-violet-100/50 rounded-xl p-4 border border-violet-200 shadow-sm">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="p-1.5 bg-violet-500 rounded-lg">
                      <CreditCard className="w-3.5 h-3.5 text-white" />
                    </div>
                    <p className="text-xs font-medium text-violet-900">Thẻ DV</p>
                  </div>
                  <p className="text-2xl font-bold text-violet-700">{employee.total_voucher_qty}</p>
                  <p className="text-xs text-violet-600 mt-1">thẻ</p>
                </div>
              </div>
            </Card>

            <Card className="p-5 bg-white shadow-md hover:shadow-lg transition-shadow">
              <h3 className="font-semibold text-sm mb-4 text-gray-900">Hiệu suất làm việc</h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                  <p className="text-xs text-gray-600 mb-1 font-medium">Doanh thu TB/đơn</p>
                  <p className="text-base font-bold text-gray-900">
                    {employee.total_orders > 0
                      ? `${(employee.total_revenue / employee.total_orders).toLocaleString("vi-VN")}đ`
                      : "0đ"}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                  <p className="text-xs text-gray-600 mb-1 font-medium">Tổng items</p>
                  <p className="text-base font-bold text-gray-900">
                    {employee.total_service_qty + employee.total_product_qty + employee.total_voucher_qty}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                  <p className="text-xs text-gray-600 mb-1 font-medium">Tỷ lệ đơn có khách</p>
                  <p className="text-base font-bold text-gray-900">
                    {employee.total_orders > 0
                      ? `${((employee.customer_order_count / employee.total_orders) * 100).toFixed(1)}%`
                      : "0%"}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                  <p className="text-xs text-gray-600 mb-1 font-medium">Khách hàng/đơn</p>
                  <p className="text-base font-bold text-gray-900">
                    {employee.total_orders > 0 ? (employee.customer_count / employee.total_orders).toFixed(2) : "0"}
                  </p>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>

      <EmployeeModal open={isEditModalOpen} onOpenChange={setIsEditModalOpen} employee={employee} />
    </div>
  )
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3 p-2">
      <div className="text-blue-600 mt-0.5">{icon}</div>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-gray-500 font-medium mb-0.5">{label}</p>
        <p className="text-xs font-semibold text-gray-900 break-words">{value}</p>
      </div>
    </div>
  )
}
