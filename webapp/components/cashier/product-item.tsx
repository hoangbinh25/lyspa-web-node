"use client"

import { Package, Star, AlertCircle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import type { IProductListItem } from "@/lib/api/product"
import { formatCurrencyVND } from "@/lib/utils/currency"
import { useState } from "react"

interface ProductItemProps {
  item: IProductListItem
  onAdd?: (product: IProductListItem) => void
}

export function ProductItem({ item, onAdd }: ProductItemProps) {
  const [isClicked, setIsClicked] = useState(false)
  const [isImageError, setIsImageError] = useState(false)
  const imageUrl = (item.image_url || "").trim()
  const hasImage = imageUrl.length > 0 && !isImageError

  const stockQuantity = Number(item?.quantity ?? 0)
  const isNegativeStock = stockQuantity < 0
  const isOutOfStock = stockQuantity === 0
  const lowStock = stockQuantity > 0 && stockQuantity < 10

  const handleClick = () => {
    if (onAdd) {
      setIsClicked(true)
      onAdd(item)
      // Remove highlight after animation
      setTimeout(() => setIsClicked(false), 300)
    }
  }

  return (
    <div
      onClick={handleClick}
      className={`group bg-white rounded-xl border transition-all duration-200 flex flex-col h-full overflow-hidden
        ${onAdd ? "cursor-pointer" : "cursor-default"}
        ${
          isClicked
            ? "border-green-500 shadow-lg ring-2 ring-green-500 ring-opacity-50 scale-[0.98]"
            : "border-gray-200 hover:border-green-400 hover:shadow-md hover:scale-[1.02]"
        }
      `}
    >
      {/* Header - Compact for small laptops */}
      <div className="bg-gradient-to-br from-green-50 to-green-100/50 p-2 lg:p-3 border-b border-green-100">
        <div className="flex items-start gap-2">
          {/* Thumbnail */}
          <div className="w-8 h-8 lg:w-10 lg:h-10 rounded-lg overflow-hidden bg-green-100 flex items-center justify-center shadow-md flex-shrink-0">
            {hasImage ? (
              <img
                src={imageUrl}
                alt={item.product_name}
                className="w-full h-full object-cover"
                loading="lazy"
                onError={() => setIsImageError(true)}
              />
            ) : (
              <Package className="w-4 h-4 lg:w-5 lg:h-5 text-green-600" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-xs lg:text-sm text-gray-900 line-clamp-2 leading-tight break-words mb-1">
              {item.product_name}
            </h3>
            <Badge
              variant="secondary"
              className="text-[9px] lg:text-[10px] px-1.5 lg:px-2 py-0.5 bg-white/80 text-green-700 border-0 font-medium rounded-md max-w-full truncate inline-block"
            >
              {item?.product_group_name || "Sản phẩm"}
            </Badge>
          </div>
        </div>
      </div>

      {/* Content - Optimized spacing for small laptops */}
      <div className="p-2 lg:p-3 flex flex-col flex-1">
        {/* Meta Information - Compact */}
        <div className="flex items-center gap-2 lg:gap-3 mb-1.5 lg:mb-2 text-[10px] lg:text-xs text-gray-600 flex-wrap">
          <div className="flex items-center gap-1">
            <Star className="w-3 h-3 lg:w-3.5 lg:h-3.5 fill-yellow-400 text-yellow-400 flex-shrink-0" />
            <span className="font-medium">{item.rate || 5}</span>
          </div>
          <div
            className={`font-semibold ${
              isNegativeStock
                ? "text-red-600"
                : isOutOfStock
                  ? "text-orange-600"
                  : lowStock
                    ? "text-amber-600"
                    : "text-emerald-600"
            }`}
          >
            Tồn: {stockQuantity}
          </div>
        </div>

        {/* Stock Status Badges - Compact */}
        {(lowStock || isOutOfStock || isNegativeStock) && (
          <div className="mb-2">
            {lowStock && (
              <Badge
                variant="outline"
                className="text-[9px] lg:text-[10px] px-1.5 lg:px-2 py-0.5 text-orange-600 border-orange-300 bg-orange-50 font-medium rounded-md"
              >
                <AlertCircle className="w-2.5 h-2.5 lg:w-3 lg:h-3 mr-0.5 lg:mr-1 flex-shrink-0" />
                Sắp hết
              </Badge>
            )}
            {isOutOfStock && (
              <Badge
                variant="outline"
                className="text-[9px] lg:text-[10px] px-1.5 lg:px-2 py-0.5 text-red-600 border-red-300 bg-red-50 font-medium rounded-md"
              >
                <AlertCircle className="w-2.5 h-2.5 lg:w-3 lg:h-3 mr-0.5 lg:mr-1 flex-shrink-0" />
                Hết hàng
              </Badge>
            )}
            {isNegativeStock && (
              <Badge
                variant="outline"
                className="text-[9px] lg:text-[10px] px-1.5 lg:px-2 py-0.5 text-red-700 border-red-400 bg-red-50 font-medium rounded-md"
              >
                <AlertCircle className="w-2.5 h-2.5 lg:w-3 lg:h-3 mr-0.5 lg:mr-1 flex-shrink-0" />
                Âm kho
              </Badge>
            )}
          </div>
        )}

        {/* Price - Full width, no button */}
        <div className="mt-auto">
          <div className="bg-gradient-to-r from-green-600 to-green-500 text-white rounded-lg px-2.5 lg:px-3 py-1.5 lg:py-2 shadow-sm">
            <div className="text-xs lg:text-sm font-bold leading-none text-center">
              {formatCurrencyVND(item.sell_price)}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
