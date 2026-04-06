"use client"

import { useMemo, useRef, useState } from "react"
import { useGetProductDetail, useUpdateProduct, useUploadProductImage } from "@/queries/product"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { ArrowLeft, Package, ShoppingCart, Users, DollarSign, Box, Edit, TrendingUp } from "lucide-react"
import Image from "next/image"
import { ProductModal } from "@/components/categories/product-modal"
import { useGetListProductGroup } from "@/queries/product-group"
import { toast } from "sonner"
import { queryClient } from "@/queries"

export default function ProductDetailPage() {
  const params = useParams()
  const router = useRouter()
  const productId = params.id ? Number(params.id) : undefined

  const [isEditModalOpen, setIsEditModalOpen] = useState(false)

  const { data: product, isLoading, error } = useGetProductDetail(productId)
  const { data: productGroupsData } = useGetListProductGroup()
  const { mutate: updateProduct, isPending: isUpdatingProduct } = useUpdateProduct()
  const { mutate: uploadProductImage, isPending } = useUploadProductImage()
  const imageInputRef = useRef<HTMLInputElement | null>(null)

  const productPayload = useMemo(() => {
    if (!product) return null
    return {
      id: productId,
      product_name: product.product_name,
      product_code: product.product_code,
      category: product.category,
      brand_name: product.brand_name,
      unit: product.unit,
      quantity: product.quantity,
      cost_price: product.cost_price,
      sell_price: product.sell_price,
      description: product.description || "",
      image_url: product.image_url || "",
      is_active: product.is_active,
      product_group_id: product.product_group_id,
    }
  }, [product, productId])

  const handleSaveProduct = (data: any) => {
    updateProduct(
      { ...data, id: productId },
      {
        onSuccess: () => {
          toast.success("Cập nhật sản phẩm thành công")
          setIsEditModalOpen(false)
          queryClient.invalidateQueries({ queryKey: ["product-detail", productId] })
          queryClient.invalidateQueries({ queryKey: ["product-list"] })
        },
        onError: () => {
          toast.error("Cập nhật sản phẩm thất bại")
        },
      },
    )
  }

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file || !productId) return
    uploadProductImage(
      { entity_id: String(productId), files: [file] },
      {
        onSuccess: (data) => {
          const nextImageUrl = data?.uploaded?.[0]?.url
          if (!nextImageUrl || !productPayload) return
          updateProduct(
            { ...productPayload, image_url: nextImageUrl },
            {
              onSuccess: () => {
                toast.success("Đã cập nhật ảnh sản phẩm")
                queryClient.invalidateQueries({ queryKey: ["product-detail", productId] })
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
          <p className="text-muted-foreground">Đang tải thông tin sản phẩm...</p>
        </div>
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <Card className="p-6 max-w-md bg-white shadow-md">
          <div className="text-center">
            <Package className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Không tìm thấy sản phẩm</h2>
            <p className="text-muted-foreground mb-4">Sản phẩm không tồn tại hoặc đã bị xóa.</p>
            <Button onClick={() => router.push("/products")} className="bg-blue-600 hover:bg-blue-700 gap-2 shadow-sm">
              <ArrowLeft className="w-4 h-4" />
              Quay lại danh sách
            </Button>
          </div>
        </Card>
      </div>
    )
  }

  const profitMargin =
    product.sell_price > 0 ? ((product.sell_price - product.cost_price) / product.sell_price) * 100 : 0

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-4">
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={() => router.push("/products")} className="gap-2">
            <ArrowLeft className="w-4 h-4" />
            Quay lại
          </Button>
          <div className="flex items-center gap-2">
            {product.is_active && (
              <span className="px-3 py-1 rounded-full text-xs font-medium bg-emerald-500 text-white shadow-sm">
                Đang kinh doanh
              </span>
            )}
            <Button
              size="sm"
              onClick={() => setIsEditModalOpen(true)}
              className="bg-blue-600 hover:bg-blue-700 gap-2 shadow-sm"
            >
              <Edit className="w-4 h-4" />
              Chỉnh sửa
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-4">
          <div className="space-y-4">
            {/* Product Image */}
            <Card className="p-5 bg-white shadow-md hover:shadow-lg transition-shadow">
              <div className="aspect-square relative bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg overflow-hidden mb-4 ring-1 ring-gray-200">
                {product.image_url ? (
                  <Image
                    src={product.image_url || "/placeholder.svg"}
                    alt={product.product_name}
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
                  disabled={isPending || isUpdatingProduct}
                  className="h-8"
                >
                  {isPending || isUpdatingProduct ? "Đang tải..." : "Cập nhật ảnh"}
                </Button>
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </div>
              <h1 className="text-lg font-bold text-gray-900 leading-tight mb-1">{product.product_name}</h1>
              <p className="text-xs text-gray-500">Mã: {product.product_code}</p>
            </Card>

            <Card className="p-4 bg-white shadow-md hover:shadow-lg transition-shadow">
              <div className="flex items-center gap-2 mb-3">
                <div className="p-1.5 bg-blue-100 rounded-lg">
                  <Box className="w-4 h-4 text-blue-600" />
                </div>
                <h3 className="font-semibold text-sm text-gray-900">Thông tin cơ bản</h3>
              </div>
              <div className="space-y-2.5">
                <InfoRow label="Danh mục" value={product.category} />
                <InfoRow label="Nhãn hiệu" value={product.brand_name} />
                <InfoRow label="Đơn vị" value={product.unit} />
                <InfoRow label="Nhóm sản phẩm" value={product.product_group_name} />
              </div>
            </Card>
          </div>

          <div className="space-y-4">
            {/* Price & Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Card className="p-5 bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-lg hover:shadow-xl transition-all hover:scale-105">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="text-sm font-medium mb-1 opacity-90">Giá bán</p>
                    <p className="text-2xl font-bold mb-2">{product.sell_price.toLocaleString("vi-VN")}đ</p>
                    <div className="space-y-0.5 text-xs opacity-80">
                      <p>Giá vốn: {product.cost_price.toLocaleString("vi-VN")}đ</p>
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
                    <p className="text-sm font-medium mb-1 opacity-90">Tồn kho</p>
                    <p className="text-2xl font-bold mb-2">{product.quantity}</p>
                    <p className="text-xs opacity-80">{product.unit}</p>
                  </div>
                  <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                    <Package className="w-6 h-6" />
                  </div>
                </div>
              </Card>

              <Card className="p-5 bg-gradient-to-br from-violet-500 to-violet-600 text-white shadow-lg hover:shadow-xl transition-all hover:scale-105">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="text-sm font-medium mb-1 opacity-90">Đã bán</p>
                    <p className="text-2xl font-bold mb-2">{product.total_sold}</p>
                    <p className="text-xs opacity-80">{product.unit}</p>
                  </div>
                  <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                    <ShoppingCart className="w-6 h-6" />
                  </div>
                </div>
              </Card>
            </div>

            <Card className="p-5 bg-white shadow-md hover:shadow-lg transition-shadow">
              <div className="flex items-center gap-2 mb-4">
                <div className="p-1.5 bg-green-100 rounded-lg">
                  <TrendingUp className="w-4 h-4 text-green-600" />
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
                  <p className="text-xl font-bold text-emerald-700">{product.total_revenue.toLocaleString("vi-VN")}đ</p>
                </div>

                <div className="bg-gradient-to-br from-blue-50 to-blue-100/50 rounded-xl p-4 border border-blue-200 shadow-sm">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="p-1.5 bg-blue-500 rounded-lg">
                      <ShoppingCart className="w-3.5 h-3.5 text-white" />
                    </div>
                    <p className="text-xs font-medium text-blue-900">Số đơn hàng</p>
                  </div>
                  <p className="text-xl font-bold text-blue-700">{product.order_count}</p>
                </div>

                <div className="bg-gradient-to-br from-violet-50 to-violet-100/50 rounded-xl p-4 border border-violet-200 shadow-sm">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="p-1.5 bg-violet-500 rounded-lg">
                      <Users className="w-3.5 h-3.5 text-white" />
                    </div>
                    <p className="text-xs font-medium text-violet-900">Số khách hàng</p>
                  </div>
                  <p className="text-xl font-bold text-violet-700">{product.customer_count}</p>
                </div>

                <div className="bg-gradient-to-br from-orange-50 to-orange-100/50 rounded-xl p-4 border border-orange-200 shadow-sm">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="p-1.5 bg-orange-500 rounded-lg">
                      <Users className="w-3.5 h-3.5 text-white" />
                    </div>
                    <p className="text-xs font-medium text-orange-900">Đơn có khách</p>
                  </div>
                  <p className="text-xl font-bold text-orange-700">{product.customer_order_count}</p>
                </div>
              </div>
            </Card>

            <Card className="p-5 bg-white shadow-md hover:shadow-lg transition-shadow">
              <h3 className="font-semibold text-sm mb-4 text-gray-900">Phân tích chi tiết</h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                  <p className="text-xs text-gray-600 mb-1 font-medium">Giá trị TB/đơn</p>
                  <p className="text-base font-bold text-gray-900">
                    {product.order_count > 0
                      ? `${(product.total_revenue / product.order_count).toLocaleString("vi-VN")}đ`
                      : "0đ"}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                  <p className="text-xs text-gray-600 mb-1 font-medium">SL TB/đơn</p>
                  <p className="text-base font-bold text-gray-900">
                    {product.order_count > 0
                      ? `${(product.total_sold / product.order_count).toFixed(1)} ${product.unit}`
                      : `0 ${product.unit}`}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                  <p className="text-xs text-gray-600 mb-1 font-medium">Tỷ lệ đơn có khách</p>
                  <p className="text-base font-bold text-gray-900">
                    {product.order_count > 0
                      ? `${((product.customer_order_count / product.order_count) * 100).toFixed(1)}%`
                      : "0%"}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                  <p className="text-xs text-gray-600 mb-1 font-medium">Lợi nhuận ước tính</p>
                  <p className="text-base font-bold text-gray-900">
                    {((product.sell_price - product.cost_price) * product.total_sold).toLocaleString("vi-VN")}đ
                  </p>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>

      <ProductModal
        open={isEditModalOpen}
        onOpenChange={setIsEditModalOpen}
        onSave={handleSaveProduct}
        product={product}
        productGroups={productGroupsData?.items || []}
        onFileUpload={uploadProductImage}
        isUploading={isPending}
      />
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
