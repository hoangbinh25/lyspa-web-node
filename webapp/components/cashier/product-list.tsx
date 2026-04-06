"use client"

import { useGetListProduct } from "@/queries/product"
import { DotLoading } from "../ui/dot-loading"
import { ProductItem } from "./product-item"
import type { IProductListItem } from "@/lib/api/product"
import { Input } from "@/components/ui/input"
import { Search } from "lucide-react"
import { useState, useMemo } from "react"

export const ProductList = ({
  onAdd,
  gridClassName,
  branchId,
}: {
  onAdd?: (product: IProductListItem) => void
  gridClassName?: string
  branchId?: number | null
}) => {
  const [searchTerm, setSearchTerm] = useState("")

  const { data: productData, isLoading } = useGetListProduct({
    page_size: 20,
    page_index: 1,
    branch_id: branchId ?? undefined,
  })

  const products = productData?.pages.flatMap((page) => page.items) || []

  const filteredProducts = useMemo(() => {
    if (!searchTerm.trim()) return products

    const lowerSearch = searchTerm.toLowerCase()
    return products.filter(
      (product) =>
        product.product_name.toLowerCase().includes(lowerSearch) ||
        product.product_code?.toLowerCase().includes(lowerSearch),
    )
  }, [products, searchTerm])

  return (
    <div className="w-full h-full flex flex-col">
      <div className="flex-shrink-0 p-4 bg-white/80 backdrop-blur-sm border-b border-gray-100">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            placeholder="Tìm kiếm sản phẩm theo tên hoặc mã"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 text-sm"
          />
        </div>
      </div>

      <div className="flex-1 overflow-auto p-4">
        {isLoading ? (
          <DotLoading />
        ) : filteredProducts.length > 0 ? (
          <div className={`grid ${gridClassName ?? "grid-cols-1 lg:grid-cols-2 xl:grid-cols-3"} gap-3`}>
            {filteredProducts.map((product) => (
              <ProductItem key={product.id} item={product} onAdd={onAdd} />
            ))}
          </div>
        ) : (
          <div className="text-center text-sm text-gray-500 py-8">Không tìm thấy sản phẩm nào</div>
        )}
      </div>
    </div>
  )
}
