"use client"

import type { IProductGroupListItem } from "@/lib/api/product-group"
import { useState } from "react"
import { ChevronDown, ChevronRight } from "lucide-react"
import type { IProductListItem } from "@/lib/api/product"
import { formatCurrencyVND } from "@/lib/utils/currency"

export const ProductGroupItem = ({
  item,
  onSelect,
  isSelected,
  selectedGroupId,
  onSelectGroup,
}: {
  item: IProductGroupListItem
  onSelect: (product: IProductListItem) => void
  isSelected: boolean
  selectedGroupId: number | null
  onSelectGroup: (groupId: number | null) => void
}) => {
  const [expanded, setExpanded] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<IProductListItem | null>(null)

  const toggleProductGroup = () => {
    setExpanded(!expanded)
    if (!expanded) {
      setSelectedProduct(null)
    }
    onSelectGroup(item.id)
  }

  const onSelectProduct = (product: IProductListItem) => {
    onSelect(product)
    setSelectedProduct(product)
    onSelectGroup(item.id)
  }

  return (
    <div className="rounded-lg border border-slate-200 overflow-hidden bg-white">
      <button
        onClick={() => toggleProductGroup()}
        className={`w-full flex items-center cursor-pointer justify-between px-4 py-3 transition-all ${isSelected
            ? "bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-500 hover:to-purple-600 text-white"
            : "bg-gradient-to-r from-slate-50 to-slate-100 hover:from-slate-100 hover:to-slate-150 text-slate-800"
          }`}
      >
        <span className="text-xs font-bold uppercase tracking-wide">{item.name}</span>
        {expanded ? (
          <ChevronDown className={`w-4 h-4 ${isSelected ? "text-white" : "text-slate-600"}`} />
        ) : (
          <ChevronRight className={`w-4 h-4 ${isSelected ? "text-white" : "text-slate-600"}`} />
        )}
      </button>

      {expanded && (
        <div className="p-2 space-y-1 bg-slate-50/30">
          {item.products && item.products.length > 0 ? (
            item.products.map((product: IProductListItem) => (
              <ProductItem
                key={product.id}
                product={product}
                onSelectItem={onSelectProduct}
                isSelected={selectedProduct?.id === product.id && selectedGroupId === item.id}
              />
            ))
          ) : (
            <p className="text-xs text-slate-500 text-center py-2">Không có sản phẩm</p>
          )}
        </div>
      )}
    </div>
  )
}

export const ProductItem = ({
  product,
  onSelectItem,
  isSelected,
}: {
  product: IProductListItem
  onSelectItem: (product: IProductListItem) => void
  isSelected: boolean
}) => {
  if (!product) return null

  return (
    <button
      key={product?.id}
      onClick={() => onSelectItem(product)}
      className={`w-full px-3 py-2.5 rounded-md transition-all cursor-pointer text-left group ${isSelected ? "bg-gradient-to-r from-purple-500 to-purple-600 shadow-sm" : "hover:bg-white hover:shadow-sm"
        }`}
    >
      <div className="flex items-center justify-between mb-1">
        <div
          className={`text-sm font-semibold ${isSelected ? "text-white" : "text-slate-900 group-hover:text-purple-700"
            }`}
        >
          {product?.product_name}
        </div>
      </div>
      <div className="flex items-center justify-between">
        <span className={`text-xs font-medium ${isSelected ? "text-purple-100" : "text-slate-500"}`}>
          Mã: {product?.product_code ?? "-"}
        </span>
        <span className={`text-xs font-semibold ${isSelected ? "text-white" : "text-slate-700"}`}>
          {formatCurrencyVND(product?.sell_price)}
        </span>
      </div>
    </button>
  )
}
