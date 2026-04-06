"use client"

import { useParams, useRouter } from "next/navigation"
import Image from "next/image"
import { ArrowLeft, BarChart3, CalendarClock, ClipboardCheck, DollarSign, Package, ShoppingCart, Star, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useGetServiceDetailById, useUpdateService, useUploadServiceImage } from "@/queries/service"
import { UnitOfMeasureLabel } from "@/lib/types/enum"
import { useRef } from "react"
import { toast } from "sonner"
import { queryClient } from "@/queries"

export default function ServiceDetailPage() {
  const params = useParams()
  const router = useRouter()
  const serviceId = params.id ? Number(params.id) : undefined
  const { data: service, isLoading, error } = useGetServiceDetailById(serviceId)
  const { mutate: updateService, isPending: isUpdatingService } = useUpdateService()
  const { mutate: uploadServiceImage, isPending } = useUploadServiceImage()
  const imageInputRef = useRef<HTMLInputElement | null>(null)

  const formatCurrency = (amount: number) => `${new Intl.NumberFormat("vi-VN").format(amount)}đ`
  const profitMargin =
    service && service.sellPrice > 0
      ? ((service.sellPrice - service.costPrice) / service.sellPrice) * 100
      : 0

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file || !serviceId) return
    uploadServiceImage(
      { entity_id: String(serviceId), files: [file] },
      {
        onSuccess: (data) => {
          const nextImageUrl = data?.uploaded?.[0]?.url
          if (!nextImageUrl || !service) return
          updateService(
            {
              id: serviceId,
              code: service.serviceCode,
              name: service.serviceName,
              image: nextImageUrl,
              sell_price: service.sellPrice,
              cost_price: service.costPrice,
              unit_of_measure: service.unitOfMeasure,
              process_time: service.processTime,
              is_active: service.isActive,
              description: service.description || "",
              service_type_id: service.serviceTypeId,
            },
            {
              onSuccess: () => {
                toast.success("Đã cập nhật ảnh dịch vụ")
                queryClient.invalidateQueries({ queryKey: ["service-detail-by-id", serviceId] })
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
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Đang tải thông tin dịch vụ...</p>
        </div>
      </div>
    )
  }

  if (error || !service) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <Card className="p-6 max-w-md bg-white shadow-md">
          <div className="text-center">
            <Package className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Không tìm thấy dịch vụ</h2>
            <p className="text-muted-foreground mb-4">Dịch vụ không tồn tại hoặc đã bị xóa.</p>
            <Button onClick={() => router.push("/services")} className="bg-blue-600 hover:bg-blue-700 gap-2 shadow-sm">
              <ArrowLeft className="w-4 h-4" />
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
          <Button variant="ghost" size="sm" onClick={() => router.push("/services")} className="gap-2">
            <ArrowLeft className="w-4 h-4" />
            Quay lại
          </Button>
          {service.isActive && (
            <span className="px-3 py-1 rounded-full text-xs font-medium bg-emerald-500 text-white shadow-sm">
              Đang hoạt động
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-4">
          <div className="space-y-4">
            <Card className="p-5 bg-white shadow-md hover:shadow-lg transition-shadow">
              <div className="aspect-square relative bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg overflow-hidden mb-4 ring-1 ring-gray-200">
                {service.imageUrl ? (
                  <Image
                    src={service.imageUrl}
                    alt={service.serviceName}
                    fill
                    className="object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Package className="w-16 h-16 text-gray-300" />
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between mb-3">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => imageInputRef.current?.click()}
                    disabled={isPending || isUpdatingService}
                    className="h-8"
                  >
                    {isPending || isUpdatingService ? "Đang tải..." : "Cập nhật ảnh"}
                  </Button>
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </div>
              <h1 className="text-lg font-bold text-gray-900 leading-tight mb-1">{service.serviceName}</h1>
              <p className="text-xs text-gray-500">Mã: {service.serviceCode}</p>
            </Card>

            <Card className="p-4 bg-white shadow-md hover:shadow-lg transition-shadow">
              <div className="flex items-center gap-2 mb-3">
                <div className="p-1.5 bg-blue-100 rounded-lg">
                  <ClipboardCheck className="w-4 h-4 text-blue-600" />
                </div>
                <h3 className="font-semibold text-sm text-gray-900">Thông tin cơ bản</h3>
              </div>
              <div className="space-y-2.5">
                <InfoRow label="Loại dịch vụ" value={service.serviceTypeName || "-"} />
                <InfoRow
                  label="Đơn vị"
                  value={UnitOfMeasureLabel[service.unitOfMeasure] || "-"}
                />
                <InfoRow label="Thời lượng" value={service.processTime || "-"} />
                <InfoRow label="Đánh giá" value={service.rate ? `${service.rate}/5` : "-"} />
              </div>
            </Card>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Card className="p-5 bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-lg hover:shadow-xl transition-all hover:scale-105">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="text-sm font-medium mb-1 opacity-90">Giá bán</p>
                    <p className="text-2xl font-bold mb-2">{formatCurrency(service.sellPrice)}</p>
                    <div className="space-y-0.5 text-xs opacity-80">
                      <p>Giá vốn: {formatCurrency(service.costPrice)}</p>
                      <p className="font-medium">Lãi: {profitMargin.toFixed(1)}%</p>
                    </div>
                  </div>
                  <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                    <DollarSign className="w-6 h-6" />
                  </div>
                </div>
              </Card>

              <Card className="p-5 bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-lg hover:shadow-xl transition-all hover:scale-105">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="text-sm font-medium mb-1 opacity-90">Đã bán</p>
                    <p className="text-2xl font-bold mb-2">{service.totalSold}</p>
                    <p className="text-xs opacity-80">{UnitOfMeasureLabel[service.unitOfMeasure] || "Lượt"}</p>
                  </div>
                  <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                    <ShoppingCart className="w-6 h-6" />
                  </div>
                </div>
              </Card>

              <Card className="p-5 bg-gradient-to-br from-violet-500 to-violet-600 text-white shadow-lg hover:shadow-xl transition-all hover:scale-105">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="text-sm font-medium mb-1 opacity-90">Đơn chứa dịch vụ</p>
                    <p className="text-2xl font-bold mb-2">{service.orderCount}</p>
                    <p className="text-xs opacity-80">Đơn hàng</p>
                  </div>
                  <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                    <BarChart3 className="w-6 h-6" />
                  </div>
                </div>
              </Card>
            </div>

            <Card className="p-5 bg-white shadow-md hover:shadow-lg transition-shadow">
              <div className="flex items-center gap-2 mb-4">
                <div className="p-1.5 bg-green-100 rounded-lg">
                  <Star className="w-4 h-4 text-green-600" />
                </div>
                <h3 className="font-semibold text-sm text-gray-900">Thống kê doanh thu</h3>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-gradient-to-br from-emerald-50 to-emerald-100/50 rounded-xl p-4 border border-emerald-200 shadow-sm">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="p-1.5 bg-emerald-500 rounded-lg">
                      <DollarSign className="w-3.5 h-3.5 text-white" />
                    </div>
                    <p className="text-xs font-medium text-emerald-900">Tổng doanh thu</p>
                  </div>
                  <p className="text-xl font-bold text-emerald-700">{formatCurrency(service.totalRevenue)}</p>
                </div>

                <div className="bg-gradient-to-br from-blue-50 to-blue-100/50 rounded-xl p-4 border border-blue-200 shadow-sm">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="p-1.5 bg-blue-500 rounded-lg">
                      <Users className="w-3.5 h-3.5 text-white" />
                    </div>
                    <p className="text-xs font-medium text-blue-900">Khách mua dịch vụ</p>
                  </div>
                  <p className="text-xl font-bold text-blue-700">{service.customerCount}</p>
                  <p className="text-xs text-blue-700 mt-1">Đơn có khách: {service.customerOrderCount}</p>
                </div>
              </div>
            </Card>

            <Card className="p-5 bg-white shadow-md hover:shadow-lg transition-shadow">
              <div className="flex items-center gap-2 mb-3">
                <div className="p-1.5 bg-purple-100 rounded-lg">
                  <CalendarClock className="w-4 h-4 text-purple-600" />
                </div>
                <h3 className="font-semibold text-sm text-gray-900">Mô tả dịch vụ</h3>
              </div>
              <p className="text-sm text-gray-600 leading-relaxed">
                {service.description || "Chưa có mô tả cho dịch vụ này."}
              </p>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-center py-2 border-b border-gray-100 last:border-0">
      <span className="text-xs text-gray-500 font-medium">{label}</span>
      <span className="text-xs font-semibold text-gray-900">{value}</span>
    </div>
  )
}
