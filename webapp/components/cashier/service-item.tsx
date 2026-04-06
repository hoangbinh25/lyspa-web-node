"use client"

import { Badge } from "@/components/ui/badge"
import type { IServiceListItem } from "@/lib/api/service"
import { formatCurrencyVND } from "@/lib/utils/currency"
import { fromMinutes } from "@/lib/utils/time"
import { Clock, Sparkles, Star } from "lucide-react"
import { useState } from "react"

interface ServiceItemProps {
  item: IServiceListItem
  onAdd?: (service: IServiceListItem) => void
}

export function ServiceItem({ item, onAdd }: ServiceItemProps) {
  const [isClicked, setIsClicked] = useState(false)
  const [isImageError, setIsImageError] = useState(false)
  const imageUrl = (item.image || "").trim()
  const hasImage = imageUrl.length > 0 && !isImageError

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
      className={`group bg-white rounded-xl border transition-all duration-200 flex flex-col h-full overflow-hidden cursor-pointer
        ${
          isClicked
            ? "border-blue-500 shadow-lg ring-2 ring-blue-500 ring-opacity-50 scale-[0.98]"
            : "border-gray-200 hover:border-blue-400 hover:shadow-md hover:scale-[1.02]"
        }
      `}
    >
      {/* Header - Compact for small laptops */}
      <div className="bg-gradient-to-br from-blue-50 to-blue-100/50 p-2 lg:p-3 border-b border-blue-100">
        <div className="flex items-start gap-2">
          {/* Thumbnail */}
          <div className="w-8 h-8 lg:w-10 lg:h-10 rounded-lg overflow-hidden bg-blue-100 flex items-center justify-center shadow-md flex-shrink-0">
            {hasImage ? (
              <img
                src={imageUrl}
                alt={item.name}
                className="w-full h-full object-cover"
                loading="lazy"
                onError={() => setIsImageError(true)}
              />
            ) : (
              <Sparkles className="w-4 h-4 lg:w-5 lg:h-5 text-blue-600" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-xs lg:text-sm text-gray-900 line-clamp-2 leading-tight break-words mb-1">
              {item.name}
            </h3>
            <Badge
              variant="secondary"
              className="text-[9px] lg:text-[10px] px-1.5 lg:px-2 py-0.5 bg-white/80 text-blue-700 border-0 font-medium rounded-md max-w-full truncate inline-block"
            >
              {item.service_type_name || "Dịch vụ"}
            </Badge>
          </div>
        </div>
      </div>

      {/* Content - Optimized spacing for small laptops */}
      <div className="p-2 lg:p-3 flex flex-col flex-1">
        {/* Meta Information - Compact */}
        <div className="flex items-center gap-2 lg:gap-3 mb-2 text-[10px] lg:text-xs text-gray-600">
          {item.process_time && (
            <div className="flex items-center gap-1">
              <Clock className="w-3 h-3 lg:w-3.5 lg:h-3.5 text-gray-400 flex-shrink-0" />
              <span className="font-medium whitespace-nowrap">{fromMinutes(Number(item.process_time), "vi")}</span>
            </div>
          )}
          <div className="flex items-center gap-1">
            <Star className="w-3 h-3 lg:w-3.5 lg:h-3.5 fill-yellow-400 text-yellow-400 flex-shrink-0" />
            <span className="font-medium">{item.rate || 5}</span>
          </div>
        </div>

        {/* Price - Full width, no button */}
        <div className="mt-auto">
          <div className="bg-gradient-to-r from-blue-600 to-blue-500 text-white rounded-lg px-2.5 lg:px-3 py-1.5 lg:py-2 shadow-sm">
            <div className="text-xs lg:text-sm font-bold leading-none text-center">
              {formatCurrencyVND(item.sell_price)}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
