"use client"

import { Button } from "@/components/ui/button"
import { Minus, Plus, Clock } from "lucide-react"
import { formatCurrencyVND } from "@/lib/utils/currency"
import { CardType } from "@/lib/types/voucher"

interface ServiceItemRowProps {
  service: {
    id: string
    name: string
    duration: string
    remaining: number
    total: number
    selected: number
  }
  index: number
  cardType: CardType
  onQuantityChange: (delta: number) => void
}

export function ServiceItemRow({ service, index, cardType, onQuantityChange }: ServiceItemRowProps) {
  const servicePercent = service.total > 0 ? (service.remaining / service.total) * 100 : 0

  return (
    <div className="flex items-center gap-3 p-2.5 bg-white rounded-lg border border-gray-100 hover:border-blue-300 hover:shadow-sm transition-all">
      {/* Index badge */}
      <div className="w-6 h-6 rounded bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-xs font-bold text-white shadow-sm flex-shrink-0">
        {index + 1}
      </div>

      {/* Service info - name and duration combined */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <p className="text-xs font-semibold text-gray-900 truncate">{service.name}</p>
          {service.duration && (
            <span className="text-[10px] text-gray-500 flex items-center gap-1 bg-gray-100 px-1.5 py-0.5 rounded-full flex-shrink-0">
              <Clock className="w-2.5 h-2.5" />
              {service.duration}
            </span>
          )}
        </div>
        {/* Progress bar with remaining text overlay - combined display */}
        <div className="relative h-5 bg-gray-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-green-400 to-emerald-500 transition-all"
            style={{ width: `${servicePercent}%` }}
          />
          <span className="absolute inset-0 flex items-center justify-center text-[10px] font-semibold text-gray-700">
            {cardType === CardType.ByAmount ? formatCurrencyVND(service.remaining) : `${service.remaining}/${service.total}`}
          </span>
        </div>
      </div>

      {/* Quantity controls */}
      <div className="flex items-center gap-2 flex-shrink-0">
        <Button
          size="sm"
          variant="outline"
          className="h-7 w-7 p-0 rounded border hover:bg-blue-500 hover:text-white hover:border-blue-500 transition-all shadow-sm disabled:opacity-30 bg-transparent"
          onClick={() => onQuantityChange(-1)}
          disabled={service.selected === 0}
        >
          <Minus className="w-3.5 h-3.5" />
        </Button>
        <span className="w-9 text-center text-sm font-bold text-gray-900 bg-gray-50 rounded py-1 border border-gray-200">
          {service.selected}
        </span>
        <Button
          size="sm"
          variant="outline"
          className="h-7 w-7 p-0 rounded border hover:bg-blue-500 hover:text-white hover:border-blue-500 transition-all shadow-sm disabled:opacity-30 bg-transparent"
          onClick={() => onQuantityChange(1)}
          disabled={service.selected >= service.remaining}
        >
          <Plus className="w-3.5 h-3.5" />
        </Button>
      </div>
    </div>
  )
}
