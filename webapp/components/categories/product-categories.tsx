"use client"

import React, { useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Search, Plus, Download, Upload, Filter, ChevronDown, Edit, Eye, Trash2, Star, Check, X, MoreHorizontal } from "lucide-react"
import { ConfirmationDialog } from "./confirmation-dialog"
import { useCreateProduct, useGetListProduct, useUpdateProduct, useUploadProductImage } from "@/queries/product"
import { useExportProductData } from "@/queries/order"
import type { ICreateProductBody, IProductListItem, IProductListQuery, IUpdateProductBody } from "@/lib/api/product"
import { useCreateProductGroup, useDeleteProductGroup, useGetListProductGroup, useUpdateProductGroup } from "@/queries/product-group"
import type { IProductGroupListItem } from "@/lib/api/product-group"
import { toast } from "../ui/use-toast"
import Image from "next/image"
import { PhotoView } from "react-photo-view"
import { formatCurrencyVND } from "@/lib/utils/currency"
import { queryClient } from "@/queries"
import { useRouter } from "next/navigation"
import { ProductModal } from "./product-modal"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export function ProductCategories() {
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<IProductGroupListItem | null>(null)

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [modalMode, setModalMode] = useState<"create" | "edit" | "view">("create")
  const [selectedProduct, setSelectedProduct] = useState<any>(null)
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false)
  const [productToDelete, setProductToDelete] = useState<any>(null)
  const [newCategoryName, setNewCategoryName] = useState("")
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null)
  const [editingCategoryName, setEditingCategoryName] = useState("")
  const [categoryToDelete, setCategoryToDelete] = useState<IProductGroupListItem | null>(null)
  const [isCategoryConfirmDialogOpen, setIsCategoryConfirmDialogOpen] = useState(false)

  const [searchParams, setSearchParams] = useState<Partial<IProductListQuery>>({})

  const router = useRouter()

  const { data: products, isLoading, isFetchingNextPage, hasNextPage, fetchNextPage } = useGetListProduct(searchParams)
  const productsData = products?.pages?.flatMap((page) => page.items) || []

  const { mutate: createProduct } = useCreateProduct()
  const { mutate: updateProduct } = useUpdateProduct()
  const { mutate: exportProduct, isPending: isExportingProduct } = useExportProductData()

  const { mutate: createProductGroup } = useCreateProductGroup()
  const { mutate: updateProductGroup } = useUpdateProductGroup()
  const { mutate: deleteProductGroup } = useDeleteProductGroup()

  const handleCategorySelect = (category: IProductGroupListItem | null) => {
    setSelectedCategory(category)
    if (!category) {
      setSearchParams((prev) => {
        const params = { ...prev }
        delete params.product_group_id
        return params
      })
    } else {
      setSearchParams((prev) => ({ ...prev, product_group_id: category.id }))
    }
  }

  const { data: productGroupsData } = useGetListProductGroup()
  const { mutate: uploadProductImage, isPending } = useUploadProductImage()

  const productFields = useMemo(
    () => [
      {
        key: "product_code",
        label: "Mã sản phẩm",
        type: "text" as const,
        required: false,
        isReadOnly: true,
        isVisible: modalMode !== "create",
      },
      {
        key: "product_name",
        label: "Tên sản phẩm",
        type: "text" as const,
        required: true,
      },

      {
        key: "product_group_id",
        label: "Danh mục",
        type: "select" as const,
        required: true,
        options:
          productGroupsData?.items?.map((item: IProductGroupListItem) => ({
            value: item.id,
            label: item.name,
          })) || [],
      },
      {
        key: "brand_name",
        label: "Nhãn hiệu",
        type: "text" as const,
        required: true,
      },

      { key: "unit", label: "Đơn vị", type: "text" as const, required: true },
      {
        key: "cost_price",
        label: "Giá gốc (VNĐ)",
        type: "number" as const,
        required: false,
      },
      {
        key: "sell_price",
        label: "Giá bán (VNĐ)",
        type: "number" as const,
        required: true,
      },
      { key: "description", label: "Mô tả", type: "textarea" as const },
      {
        key: "image_url",
        label: "Hình ảnh",
        type: "file" as const,
        onFileUpload: uploadProductImage,
        isLoading: isPending,
      },
      {
        key: "is_active",
        label: "Trạng thái",
        type: "select" as const,
        required: true,
        options: [
          { value: "true", label: "Còn hàng" },
          { value: "false", label: "Hết hàng" },
        ],
      },
    ],
    [productGroupsData],
  )

  const handleCreateProduct = () => {
    setSelectedProduct(null)
    setModalMode("create")
    setIsModalOpen(true)
  }

  const handleEditProduct = (product: any) => {
    setSelectedProduct(product)
    setModalMode("edit")
    setIsModalOpen(true)
  }

  const handleViewProduct = (product: IProductListItem) => {
    router.push(`/products/${product.id}`)
  }

  const handleDeleteProduct = (product: any) => {
    setProductToDelete(product)
    setIsConfirmDialogOpen(true)
  }

  const handleSaveProduct = (data: ICreateProductBody | IUpdateProductBody) => {
    if (modalMode === "create") {
      const body = {
        ...data,
      }
      createProduct(body, {
        onSuccess: () => {
          toast({
            title: "Thành công",
            description: "Thêm sản phẩm thành công",
          })
          setIsModalOpen(false)
          queryClient.invalidateQueries({ queryKey: ["product-group-list"] })
          queryClient.invalidateQueries({ queryKey: ["product-list"] })
        },
        onError: () => {
          toast({
            title: "Thất bại",
            description: "Thêm sản phẩm thất bại",
          })
        },
      })
    } else if (modalMode === "edit") {
      const body = {
        ...data,
        id: selectedProduct.id,
      }
      updateProduct(body, {
        onSuccess: () => {
          toast({
            title: "Thành công",
            description: "Chỉnh sửa sản phẩm thành công",
          })
          setIsModalOpen(false)
          queryClient.invalidateQueries({ queryKey: ["product-group-list"] })
          queryClient.invalidateQueries({ queryKey: ["product-list"] })
        },
        onError: () => {
          toast({
            title: "Thất bại",
            description: "Chỉnh sửa sản phẩm thất bại",
          })
        },
      })
    }
  }

  const confirmDeleteProduct = () => {
    if (productToDelete) {
      setProductToDelete(null)
    }
  }

  const handleCreateCategory = () => {
    if (newCategoryName.trim()) {
      createProductGroup(
        { name: newCategoryName.trim() },
        {
          onSuccess: () => {
            setNewCategoryName("")
            toast({
              title: "Thành công",
              description: "Tạo nhóm sản phẩm thành công",
            })
          },
          onError: () => {
            toast({
              title: "Thất bại",
              description: "Lỗi khi tạo nhóm sản phẩm",
            })
          },
        },
      )
    }
  }

  const handleStartEditCategory = (category: IProductGroupListItem) => {
    setEditingCategoryId(category.id)
    setEditingCategoryName(category.name)
  }

  const handleCancelEditCategory = () => {
    setEditingCategoryId(null)
    setEditingCategoryName("")
  }

  const handleSaveCategory = () => {
    if (!editingCategoryId || !editingCategoryName.trim()) return

    updateProductGroup(
      {
        id: editingCategoryId,
        name: editingCategoryName.trim(),
      },
      {
        onSuccess: () => {
          toast({
            title: "Thành công",
            description: "Chỉnh sửa nhóm sản phẩm thành công",
          })
          handleCancelEditCategory()
        },
        onError: () => {
          toast({
            title: "Thất bại",
            description: "Chỉnh sửa nhóm sản phẩm thất bại",
          })
        },
      },
    )
  }

  const handleDeleteCategory = (category: IProductGroupListItem) => {
    setCategoryToDelete(category)
    setIsCategoryConfirmDialogOpen(true)
  }

  const confirmDeleteCategory = () => {
    if (!categoryToDelete) return

    deleteProductGroup(categoryToDelete.id, {
      onSuccess: (response) => {
        const isSuccess = response?.isSuccess ?? response?.IsSuccess ?? true
        const errorMessage =
          response?.errorMessage ??
          response?.ErrorMessage ??
          "Xóa nhóm sản phẩm thất bại"

        if (!isSuccess) {
          toast({
            title: "Thất bại",
            description: errorMessage,
          })
          return
        }

        if (selectedCategory?.id === categoryToDelete.id) {
          handleCategorySelect(null)
        }
        toast({
          title: "Thành công",
          description: "Xóa nhóm sản phẩm thành công",
        })
        setCategoryToDelete(null)
      },
      onError: () => {
        toast({
          title: "Thất bại",
          description: "Xóa nhóm sản phẩm thất bại",
        })
      },
    })
  }

  const handleSearch = (term: string) => {
    setSearchTerm(term)
    setSearchParams((prev) => ({ ...prev, text_search: term }))
  }

  const handleScroll = () => {
    if (window.innerHeight + document.documentElement.scrollTop !== document.documentElement.offsetHeight) return
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage()
    }
  }

  React.useEffect(() => {
    window.addEventListener("scroll", handleScroll)
    return () => {
      window.removeEventListener("scroll", handleScroll)
    }
  }, [hasNextPage, isFetchingNextPage])

  return (
    <div className="flex h-full">
      {/* Left Sidebar - Categories */}
      <div className="w-64 bg-white/80 backdrop-blur-sm border-r border-white/20 flex flex-col overflow-y-auto">
        <div className="p-4 border-b border-gray-100">
          <h3 className="font-semibold text-[#323130] mb-3">Phân nhóm sản phẩm</h3>
          <div className="space-y-2">
            <button
              onClick={() => handleCategorySelect(null)}
              className={`flex min-h-10 w-full items-center rounded-lg px-3 py-2 text-left text-sm leading-snug whitespace-normal break-words transition-colors ${!searchParams.product_group_id
                ? "bg-gradient-to-r from-[#4a90e2] to-[#3f7bc0] text-white"
                : "text-[#323130] hover:bg-gray-50"
                }`}
            >
              Tất cả
            </button>
            {productGroupsData?.items.map((category: IProductGroupListItem) => (
              <div
                key={category.id}
                className={`group w-full rounded-lg text-sm transition-colors ${selectedCategory?.id === category.id
                  ? "bg-gradient-to-r from-[#4a90e2] to-[#3f7bc0] text-white "
                  : "text-[#323130] hover:bg-gray-50"
                  }`}
              >
                {editingCategoryId === category.id ? (
                  <div className="flex items-center gap-2 p-2">
                    <Input
                      value={editingCategoryName}
                      onChange={(event) => setEditingCategoryName(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") handleSaveCategory()
                        if (event.key === "Escape") handleCancelEditCategory()
                      }}
                      className="h-8 bg-white text-[#323130]"
                      autoFocus
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-8 w-8 p-0 hover:bg-emerald-100"
                      onClick={handleSaveCategory}
                    >
                      <Check className="w-4 h-4 text-emerald-600" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-8 w-8 p-0 hover:bg-gray-200"
                      onClick={handleCancelEditCategory}
                    >
                      <X className="w-4 h-4 text-gray-500" />
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 p-1">
                    <button
                      type="button"
                      onClick={() => handleCategorySelect(category)}
                      className="flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 px-2 py-2 text-left"
                    >
                      <span className="min-w-0 flex-1 self-center whitespace-normal break-words leading-snug">
                        {category.name}
                      </span>
                      <span className="shrink-0 self-center text-xs opacity-70">
                        ({category.number_of_pruduct})
                      </span>
                    </button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className={`h-8 w-8 shrink-0 p-0 transition-opacity ${selectedCategory?.id === category.id
                            ? "opacity-100 hover:bg-white/20"
                            : "opacity-100 text-slate-500"
                            }`}
                          aria-label={`Tùy chọn cho nhóm ${category.name}`}
                        >
                          <MoreHorizontal className="w-4 h-4 text-slate-500" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent
                        align="end"
                        className="w-36 rounded-md border border-gray-200 shadow-lg"
                      >
                        <DropdownMenuItem
                          onClick={() => handleStartEditCategory(category)}
                          className="cursor-pointer"
                        >
                          <Edit className="w-4 h-4" />
                          <span>Sửa nhóm</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleDeleteCategory(category)}
                          className="cursor-pointer text-red-600 focus:text-red-600"
                          variant="destructive"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>Xóa nhóm</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="p-4">
          <Input
            placeholder="nhập tên nhóm..."
            className="mb-2 text-sm"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
          />
          <Button
            size="sm"
            disabled={!newCategoryName}
            onClick={handleCreateCategory}
            className="w-full bg-gradient-to-r from-[#4a90e2]  hover:from-[#3f7bc0] to-[#2563eb] text-white disabled:opacity-50"
          >
            <Plus className="w-4 h-4 mr-2" />
            Tạo nhóm
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header Actions */}
        <div className="bg-white/80 backdrop-blur-sm border-b border-white/20 p-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-[#323130]">Quản lý sản phẩm</h2>
            <div className="flex space-x-2">
              <Button size="sm" variant="outline" className="text-[#4a90e2] border-[#4a90e2] bg-transparent">
                <Eye className="w-4 h-4 mr-2" />
                Chép từ chi nhánh
              </Button>
              <Button size="sm" className="bg-gradient-to-r from-[#06b6d4] to-[#0891b2] text-white">
                <Upload className="w-4 h-4 mr-2" />
                Nhập từ Excel
              </Button>
              <Button
                size="sm"
                disabled={isExportingProduct}
                className="bg-gradient-to-r from-[#f59e0b] to-[#d97706] text-white"
                onClick={() => {
                  exportProduct(undefined, {
                    onSuccess: (data) => {
                      const url = data.file_url || data.url
                      if (url) {
                        window.open(url, "_blank")
                        return
                      }
                      toast({
                        title: "Không tìm thấy link file Excel",
                        description: "Vui lòng thử lại sau",
                      })
                    },
                  })
                }}
              >
                <Download className="w-4 h-4 mr-2" />
                {isExportingProduct ? "Đang xuất..." : "Xuất ra Excel"}
              </Button>
              <Button
                size="sm"
                onClick={handleCreateProduct}
                className="bg-gradient-to-r from-[#10b981] to-[#059669] text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                Tạo sản phẩm mới
              </Button>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Tìm kiếm theo tên hoặc mã sản phẩm"
                value={searchTerm}
                onChange={(e) => handleSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            {/* <Button variant="outline" size="sm">
              <Filter className="w-4 h-4 mr-2" />
              Tất cả các chi nhánh
              <ChevronDown className="w-4 h-4 ml-2" />
            </Button>
            <Button variant="outline" size="sm">
              Tùy chọn nội dung hiển thị
              <ChevronDown className="w-4 h-4 ml-2" />
            </Button> */}
          </div>

          {/* <div className="flex items-center justify-between mt-4">
            <span className="text-sm text-gray-600">
              Hiện 1 đến {Math.min(10, productsData?.length)} của{" "}
              {productsData?.length} kết quả
            </span>
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-600">Hiển thị</span>
              <select className="border border-gray-300 rounded px-2 py-1 text-sm">
                <option>10</option>
                <option>25</option>
                <option>50</option>
              </select>
              <span className="text-sm text-gray-600">kết quả</span>
            </div>
          </div> */}
        </div>

        {/* Products Table */}
        <div className="flex-1 overflow-auto p-4" onScroll={handleScroll}>
          <div className="bg-white rounded-lg shadow-sm border border-gray-100">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    {/* <th className="text-left p-3 text-sm font-medium text-[#323130]">
                      <input type="checkbox" className="rounded" />
                    </th> */}
                    <th className="text-left p-3 text-sm font-medium text-[#323130]">Ảnh</th>
                    <th className="text-left p-3 text-sm font-medium text-[#323130]">Sản phẩm</th>
                    <th className="text-left p-3 text-sm font-medium text-[#323130]">Nhãn Hiệu</th>
                    <th className="text-left p-3 text-sm font-medium text-[#323130]">Đơn vị</th>
                    <th className="text-left p-3 text-sm font-medium text-[#323130]">Giá gốc</th>
                    <th className="text-left p-3 text-sm font-medium text-[#323130]">Giá bán</th>
                    <th className="text-left p-3 text-sm font-medium text-[#323130]">Đánh giá</th>
                    <th className="text-left p-3 text-sm font-medium text-[#323130]">Tình trạng</th>
                    <th className="text-left p-3 text-sm font-medium text-[#323130]">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {productsData.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center py-8 text-gray-500">
                        Không tìm thấy kết quả nào
                      </td>
                    </tr>
                  ) : (
                    productsData?.map((product: IProductListItem) => (
                      <tr key={product.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                        {/* <td className="p-3">
                          <input type="checkbox" className="rounded" />
                        </td> */}
                        <td className="p-3">
                          <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                            {product?.image_url ? (
                              <PhotoView src={product?.image_url}>
                                <Image
                                  src={product?.image_url || "/placeholder.svg"}
                                  alt={product.product_name}
                                  width={50}
                                  height={50}
                                />
                              </PhotoView>
                            ) : (
                              <span className="text-xs text-gray-500">IMG</span>
                            )}
                          </div>
                        </td>
                        <td className="p-3">
                          <div>
                            <div
                              className="font-medium text-[#4a90e2] text-sm cursor-pointer hover:underline"
                              onClick={() => handleViewProduct(product)}
                            >
                              {product.product_name}
                            </div>
                            <div className="text-xs text-gray-500">Mã: {product.product_code}</div>
                          </div>
                        </td>
                        <td className="p-3 text-sm text-[#323130]">{product.brand_name}</td>
                        <td className="p-3 text-sm text-[#323130]">{product.unit}</td>
                        <td className="p-3">
                          <span className="font-medium text-[#10b981] text-sm">
                            {formatCurrencyVND(product.cost_price)}
                          </span>
                        </td>
                        <td className="p-3">
                          <span className="font-medium text-[#10b981] text-sm">
                            {formatCurrencyVND(product.sell_price)}
                          </span>
                        </td>
                        <td className="p-3">
                          <span className="font-medium fill-yellow-500 text-yellow-500 text-sm flex">
                            {Array.from({ length: product.rate || 5 }).map((_, index) => (
                              <Star key={index} className="w-4 h-4" />
                            ))}
                          </span>
                        </td>
                        <td className="p-3">
                          <span
                            className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${product.is_active ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
                              }`}
                          >
                            {product.is_active ? "Còn hàng" : "Hết hàng"}
                          </span>
                        </td>
                        <td className="p-3">
                          <div className="flex items-center space-x-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 w-8 p-0 cursor-pointer hover:bg-blue-100"
                              onClick={() => handleViewProduct(product)}
                            >
                              <Eye className="w-4 h-4 text-[#4a90e2]" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 w-8 p-0 cursor-pointer hover:bg-blue-200"
                              onClick={() => handleEditProduct(product)}
                            >
                              <Edit className="w-4 h-4 text-[#4a90e2]" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 w-8 p-0 cursor-pointer hover:bg-red-200"
                              onClick={() => handleDeleteProduct(product)}
                            >
                              <Trash2 className="w-4 h-4 text-red-500" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {/* <div className="flex items-center justify-between p-4 border-t border-gray-100">
              <span className="text-sm text-gray-600">1 to 10 of 3,694</span>
              <div className="flex space-x-1 ml-4">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 w-8 p-0 bg-transparent"
                >
                  1
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 w-8 p-0 bg-transparent"
                >
                  2
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 w-8 p-0 bg-transparent"
                >
                  3
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 w-8 p-0 bg-transparent"
                >
                  4
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 w-8 p-0 bg-transparent"
                >
                  5
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 w-8 p-0 bg-transparent"
                >
                  ...
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 w-8 p-0 bg-transparent"
                >
                  11
                </Button>
              </div>
            </div> */}
          </div>
        </div>
      </div>

      <ProductModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        onSave={handleSaveProduct}
        product={selectedProduct}
        productGroups={productGroupsData?.items || []}
        onFileUpload={uploadProductImage}
        isUploading={isPending}
      />

      <ConfirmationDialog
        isOpen={isConfirmDialogOpen}
        onClose={() => setIsConfirmDialogOpen(false)}
        onConfirm={confirmDeleteProduct}
        title="Xác nhận xóa"
        message={`Bạn có chắc chắn muốn xóa sản phẩm "${productToDelete?.name}"? Hành động này không thể hoàn tác.`}
        confirmText="Xóa"
        cancelText="Hủy"
        type="danger"
      />

      <ConfirmationDialog
        isOpen={isCategoryConfirmDialogOpen}
        onClose={() => {
          setIsCategoryConfirmDialogOpen(false)
          setCategoryToDelete(null)
        }}
        onConfirm={confirmDeleteCategory}
        title="Xác nhận xóa nhóm"
        message={`Bạn có chắc chắn muốn xóa nhóm sản phẩm "${categoryToDelete?.name}"?`}
        confirmText="Xóa"
        cancelText="Hủy"
        type="danger"
      />
    </div>
  )
}
